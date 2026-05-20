import os
import subprocess
import sys
import socket

def check_port(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('localhost', port)) == 0

def main():
    print("=" * 50)
    print("🚀 IntelliSOC Native Orchestrator")
    print("=" * 50)
    
    # 1. Check MongoDB
    print("🔍 Checking MongoDB...", end=" ", flush=True)
    if check_port(27017):
        print("[OK]")
    else:
        print("[NOT FOUND]")
        print("⚠️ Warning: MongoDB not detected on localhost:27017.")

    # 2. Start Backend
    print("🐍 Starting Backend...", end=" ", flush=True)
    backend_dir = os.path.join(os.getcwd(), "backend")
    # Path to the virtual environment python executable
    if os.name == 'nt':  # Windows
        python_exe = os.path.join(backend_dir, 'venv', 'Scripts', 'python.exe')
    else:  # Linux/Mac
        python_exe = os.path.join(backend_dir, 'venv', 'bin', 'python')

    if not os.path.exists(python_exe):
        python_exe = sys.executable # Fallback to system python

    # Open in a new terminal window on Windows
    subprocess.Popen(["start", "cmd", "/k", f"{python_exe} -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"], 
                     cwd=backend_dir, shell=True)
    print("[DONE]")

    # 3. Start Frontend
    print("⚛️ Starting Frontend...", end=" ", flush=True)
    # Open in a new terminal window on Windows
    subprocess.Popen(["start", "cmd", "/k", "npm run dev"], 
                     cwd=os.path.join(os.getcwd(), "frontend"), shell=True)
    print("[DONE]")

    print("=" * 50)
    print("✅ All services triggered!")
    print("Backend: http://localhost:8000")
    print("Frontend: http://localhost:5173")
    print("=" * 50)
    print("Keep these windows open during development.")

if __name__ == "__main__":
    main()
