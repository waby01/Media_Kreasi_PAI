"""Manual idempotent seed/reset script — NOT imported by server.py.

    cd /app/backend && python seed.py
"""

import asyncio

from lib.db import db, ensure_indexes
from lib.seed_data import reset_bank_data


async def main() -> None:
    counts = await reset_bank_data(db)
    await ensure_indexes()
    print(f"Seeded {counts['verses']} ayat (Surah Al-Insyirah) and {counts['angels']} kartu malaikat.")


if __name__ == "__main__":
    asyncio.run(main())
