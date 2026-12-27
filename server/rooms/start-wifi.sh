#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then python3 -m venv .venv; fi
.venv/bin/python -c 'import aiohttp' 2>/dev/null || .venv/bin/python -m pip install -r requirements.txt
exec .venv/bin/python -B serve.py --bind 0.0.0.0
