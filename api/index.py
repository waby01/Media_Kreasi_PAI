import sys
from pathlib import Path

# Mengarahkan path agar import dari folder backend (seperti lib.db, routers) terbaca
backend_dir = Path(__file__).resolve().parent.parent / "backend"
sys.path.insert(0, str(backend_dir))

from server import app