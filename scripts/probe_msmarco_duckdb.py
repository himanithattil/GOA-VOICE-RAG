import json

import duckdb


FILES = {
    "Gujarati": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/gujval.parquet?download=true",
    "Hindi": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/hinval.parquet?download=true",
}


def quote(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


connection = duckdb.connect(":memory:")
connection.execute("SET enable_object_cache = true")

for language, url in FILES.items():
    query = f"""
      SELECT query, Answer, query_id, Eng_Query, Eng_Answer
      FROM read_parquet({quote(url)})
      LIMIT 8
    """
    rows = connection.execute(query).fetchall()
    print(json.dumps({"language": language, "rows": rows}, ensure_ascii=False, default=str))
