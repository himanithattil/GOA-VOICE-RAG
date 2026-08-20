import json

import duckdb


FILES = {
    "Hindi": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/hinval.parquet?download=true",
    "Gujarati": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/gujval.parquet?download=true",
}
SOURCE_URL = "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI"


def quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def compact(value: str) -> str:
    return " ".join(value.replace("\u0000", " ").split())


def selected_passage(passages: dict, passage_field: str, fallback: str) -> str:
    flags = passages.get("is_selected") or []
    candidates = passages.get(passage_field) or []
    selected = [text for index, text in enumerate(candidates) if index < len(flags) and flags[index] == 1]
    value = selected[0] if selected else (candidates[0] if candidates else fallback)
    return compact(value)[:1600]


def metadata_summary(source_lang: str, target_lang: str, meta: dict, query_id: int) -> str:
    model = meta.get("model_name", "not listed") if meta else "not listed"
    return f"MSMARCO-XI metadata — query_id: {query_id}; source: {source_lang}; target: {target_lang}; translation model: {model}."


def load_rows(connection: duckdb.DuckDBPyConnection, url: str):
    return connection.execute(f"""
        SELECT query, Answer, query_id, Eng_Query, Eng_Answer, source_lang, target_lang, meta, passages
        FROM read_parquet({quote(url)})
        WHERE Eng_Answer NOT LIKE 'No Answer%'
          AND length(Answer) BETWEEN 12 AND 600
          AND Answer NOT LIKE 'कोई उत्तर%'
          AND Answer NOT LIKE 'કોઈ જવાબ%'
          AND Answer NOT LIKE '%�%'
          AND query_id NOT IN (227261)
        LIMIT 6
    """).fetchall()


connection = duckdb.connect(":memory:")
connection.execute("SET enable_object_cache = true")

language_rows = {language: load_rows(connection, url) for language, url in FILES.items()}
english_rows = language_rows["Hindi"]
records = []

for query, answer, query_id, eng_query, eng_answer, source_lang, target_lang, meta, passages in english_rows:
    passage = selected_passage(passages, "English_passages", eng_answer)
    records.append({
        "id": f"msmarco-en-{query_id}",
        "title": f"MSMARCO-XI English Q&A #{query_id}",
        "content": f"Question: {compact(eng_query)}\n\nAnswer: {compact(eng_answer)}\n\nSelected supporting passage: {passage}\n\n{metadata_summary(source_lang, target_lang, meta, query_id)}",
        "language": "English",
    })

for language, rows in language_rows.items():
    prefix = "hi" if language == "Hindi" else "gu"
    question_label = "प्रश्न" if language == "Hindi" else "પ્રશ્ન"
    answer_label = "उत्तर" if language == "Hindi" else "જવાબ"
    passage_label = "चयनित सहायक अंश" if language == "Hindi" else "પસંદ કરેલો આધાર અંશ"
    metadata_label = "मेटाडेटा" if language == "Hindi" else "મેટાડેટા"
    for query, answer, query_id, _, _, source_lang, target_lang, meta, passages in rows:
        passage = selected_passage(passages, "Translated_passages", answer)
        records.append({
            "id": f"msmarco-{prefix}-{query_id}",
            "title": f"MSMARCO-XI {language} Q&A #{query_id}",
            "content": f"{question_label}: {compact(query)}\n\n{answer_label}: {compact(answer)}\n\n{passage_label}: {passage}\n\n{metadata_label}: {metadata_summary(source_lang, target_lang, meta, query_id)}",
            "language": language,
        })

print("DELETE FROM knowledge_chunks WHERE id LIKE 'seed-%' OR id LIKE 'msmarco-%';")
for record in records:
    print(
        "INSERT INTO knowledge_chunks "
        "(id, title, content, language, sourceLabel, sourceUrl, isActive) VALUES "
        f"({quote(record['id'])}, {quote(record['title'])}, {quote(record['content'])}, "
        f"{quote(record['language'])}, 'AI4Bharat MSMARCO-XI validation subset', "
        f"{quote(SOURCE_URL)}, 1);"
    )

with open("/home/ubuntu/Downloads/msmarco_import_preview.json", "w", encoding="utf-8") as handle:
    json.dump(records, handle, ensure_ascii=False, indent=2)
