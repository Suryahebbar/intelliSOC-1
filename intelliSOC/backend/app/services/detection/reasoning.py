"""
Plain-English Reasoning Engine
Generates human-readable explanations for why an alert was raised,
including false positive indicators
"""
from typing import Dict, Any


REASONING_TEMPLATES = {
    "brute_force": {
        "reasoning": (
            "This alert was triggered because {attempt_count} failed authentication attempts "
            "were observed from {src_ip} within a short window. "
            "Legitimate users typically fail login 1-3 times. "
            "This pattern — rapid sequential attempts with rotating usernames — "
            "is consistent with automated credential stuffing tools like Hydra or Medusa."
        ),
        "false_positive_check": (
            "FALSE POSITIVE UNLIKELY: No single user legitimately attempts {attempt_count}+ "
            "logins in rapid succession. Confidence boosted by cross-layer endpoint activity."
        )
    },
    "c2_beacon": {
        "reasoning": (
            "Periodic HTTPS connections from {src_ip} to {dst_ip} were detected at "
            "near-regular {interval}s intervals with consistent small payload sizes (200-500 bytes). "
            "This beacon pattern — low volume, high regularity, encrypted channel — "
            "matches known C2 frameworks including Cobalt Strike and Metasploit."
        ),
        "false_positive_check": (
            "FALSE POSITIVE POSSIBLE: Legitimate software (telemetry, NTP, update checks) "
            "can exhibit similar patterns. However, the destination domain {dst_domain} "
            "does not match known software update endpoints. Registry persistence "
            "confirmed on endpoint layer — escalating to HIGH confidence."
        )
    },
    "lateral_movement": {
        "reasoning": (
            "Internal SMB/WMI connections were observed from {src_ip} to {num_targets} "
            "internal hosts within {timespan}s of initial compromise. "
            "LSASS memory access and credential dumping tools detected on endpoint layer. "
            "This movement pattern — recon → credential harvest → multi-hop spread — "
            "matches MITRE ATT&CK T1021 (Remote Services)."
        ),
        "false_positive_check": (
            "FALSE POSITIVE UNLIKELY: Admin tools (PsExec, WMI) used outside business hours "
            "combined with LSASS access is rarely legitimate. "
            "Cross-layer correlation (network + endpoint) confirms malicious intent."
        )
    },
    "data_exfiltration": {
        "reasoning": (
            "Outbound data transfer of {data_volume}MB to {dst_ip} ({dst_domain}) was detected. "
            "Prior to transfer: bulk file enumeration ({files_accessed} files), "
            "archive creation, and database query ({rows} rows). "
            "Transfer occurred in {num_chunks} chunks to avoid DLP thresholds."
        ),
        "false_positive_check": (
            "FALSE POSITIVE INDICATOR: This could resemble a legitimate admin backup. "
            "Key differentiators: destination {dst_domain} is not a known corporate backup endpoint, "
            "archive was deleted after transfer (anti-forensics), "
            "and Windows Event Log was cleared — strong indicators of malicious intent."
        )
    },
    "false_positive_exfil": {
        "reasoning": (
            "Large outbound transfer of {data_volume}MB detected from {src_ip}. "
            "Surface-level pattern matches data exfiltration signature."
        ),
        "false_positive_check": (
            "⚠️ FALSE POSITIVE DETECTED: Destination {dst_domain} matches known corporate "
            "cloud backup provider (AWS S3). Transfer occurred during business hours "
            "by authenticated admin user '{user}'. No prior file enumeration or "
            "archive creation detected. No log clearing observed. "
            "RECOMMENDATION: Whitelist this backup job — this is NOT malicious."
        )
    }
}


def generate_reasoning(attack_type: str, context: Dict[str, Any]) -> Dict[str, str]:
    """
    Generate plain-English reasoning for an alert.
    Returns reasoning and false_positive_check strings.
    """
    template = REASONING_TEMPLATES.get(attack_type, {
        "reasoning": f"Suspicious activity detected matching {attack_type} pattern.",
        "false_positive_check": "Manual review recommended."
    })

    def safe_format(text: str) -> str:
        try:
            return text.format(**context)
        except KeyError:
            return text

    return {
        "reasoning": safe_format(template["reasoning"]),
        "false_positive_check": safe_format(template["false_positive_check"]),
        "is_false_positive": attack_type == "false_positive_exfil"
    }