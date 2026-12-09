"""Seed data for KREASI PAI + auto-seed helpers.

- Surah Al-Insyirah (8 verses, Uthmani text with harakat + Indonesian translation)
- The 10 angels (Malaikat) and their duties in Indonesian

`seed_if_empty()` is called from server.py's lifespan (auto-seed on startup).
`reset_bank_data(db)` powers the teacher's "Reset ke Data Awal" button and seed.py.
"""

import logging

from lib.db import db

logger = logging.getLogger(__name__)

SURAH_NAME = "Al-Insyirah"

AL_INSYIRAH_VERSES: list[dict] = [
    {
        "verse_number": 1,
        "arabic_text": "اَلَمْ نَشْرَحْ لَكَ صَدْرَكَۙ",
        "translation": "Tidakkah Kami telah melapangkan dadamu (Muhammad)?",
    },
    {
        "verse_number": 2,
        "arabic_text": "وَوَضَعْنَا عَنْكَ وِزْرَكَۙ",
        "translation": "Dan Kami telah menghilangkan bebanmu daripadamu,",
    },
    {
        "verse_number": 3,
        "arabic_text": "الَّذِيْٓ اَنْقَضَ ظَهْرَكَۙ",
        "translation": "yang memberatkan punggungmu?",
    },
    {
        "verse_number": 4,
        "arabic_text": "وَرَفَعْنَا لَكَ ذِكْرَكَۗ",
        "translation": "Dan Kami tinggikan bagimu sebutan (nama)mu.",
    },
    {
        "verse_number": 5,
        "arabic_text": "فَاِنَّ مَعَ الْعُسْرِ يُسْرًاۙ",
        "translation": "Maka sesungguhnya bersama kesulitan ada kemudahan.",
    },
    {
        "verse_number": 6,
        "arabic_text": "اِنَّ مَعَ الْعُسْرِ يُسْرًاۗ",
        "translation": "Sesungguhnya bersama kesulitan ada kemudahan.",
    },
    {
        "verse_number": 7,
        "arabic_text": "فَاِذَا فَرَغْتَ فَانْصَبْۙ",
        "translation": "Apabila engkau telah selesai (dari suatu urusan), tetaplah bekerja keras (untuk urusan yang lain).",
    },
    {
        "verse_number": 8,
        "arabic_text": "وَاِلٰى رَبِّكَ فَارْغَبْࣖ",
        "translation": "Dan hanya kepada Tuhanmulah engkau berharap (tumpuan).",
    },
]

ANGELS: list[dict] = [
    {"name": "Jibril", "duty": "Menerima dan menyampaikan wahyu Allah kepada para Nabi dan Rasul."},
    {"name": "Mikail", "duty": "Membagi rezeki dan memelihara makhluk ciptaan Allah."},
    {"name": "Israfil", "duty": "Meniup sangkakala pada hari kiamat nanti."},
    {"name": "Izrail", "duty": "Mencabut nyawa makhluk hidup atas izin Allah (Malaikat Maut)."},
    {"name": "Munkar", "duty": "Menanyai manusia di alam kubur tentang Tuhannya, agamanya, dan nabi terakhirnya."},
    {"name": "Nakir", "duty": "Menanyai manusia di alam kubur tentang Tuhannya, agamanya, dan nabi terakhirnya."},
    {"name": "Raqib", "duty": "Mencatat segala amal kebaikan yang dilakukan manusia."},
    {"name": "Atid", "duty": "Mencatat segala amal keburukan yang dilakukan manusia."},
    {"name": "Malik", "duty": "Menjaga pintu neraka."},
    {"name": "Ridwan", "duty": "Menjaga pintu surga."},
]


async def _insert_verses(db_handle) -> int:
    from models.game import Verse

    for v in AL_INSYIRAH_VERSES:
        verse = Verse(
            surah_name=SURAH_NAME,
            verse_number=v["verse_number"],
            arabic_text=v["arabic_text"],
            translation=v["translation"],
            topic="Roda Ayat",
        )
        await db_handle.verses.insert_one(verse.model_dump())
    return len(AL_INSYIRAH_VERSES)


async def _insert_angels(db_handle) -> int:
    from models.game import Angel

    for a in ANGELS:
        angel = Angel(name=a["name"], duty=a["duty"])
        await db_handle.angels.insert_one(angel.model_dump())
    return len(ANGELS)


async def seed_if_empty() -> None:
    """Auto-seed on startup: only fills collections that are empty."""
    try:
        if await db.verses.count_documents({}) == 0:
            n = await _insert_verses(db)
            logger.info("Seeded %d verses (Surah Al-Insyirah)", n)
        if await db.angels.count_documents({}) == 0:
            n = await _insert_angels(db)
            logger.info("Seeded %d angels", n)
    except Exception as exc:  # never block boot on seeding
        logger.error("seed_if_empty: %s", exc)


async def reset_bank_data(db_handle) -> dict:
    """Wipe the content banks and restore the original seed data."""
    await db_handle.verses.delete_many({})
    verses = await _insert_verses(db_handle)
    await db_handle.angels.delete_many({})
    angels = await _insert_angels(db_handle)
    return {"verses": verses, "angels": angels}
