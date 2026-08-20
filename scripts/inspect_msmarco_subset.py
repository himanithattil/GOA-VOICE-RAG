import json

import fsspec
import pyarrow.parquet as pq


FILES = {
    "Gujarati": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/gujval.parquet?download=true",
    "Hindi": "https://huggingface.co/datasets/ai4bharat/MSMARCO-XI/resolve/main/validation/hinval.parquet?download=true",
}


def inspect(language: str, url: str) -> None:
    filesystem = fsspec.filesystem("http")
    with filesystem.open(url, "rb", block_size=2 * 1024 * 1024) as handle:
        parquet = pq.ParquetFile(handle)
        table = parquet.read_row_group(0).slice(0, 1)
        record = table.to_pylist()[0]
        print(json.dumps({
            "language": language,
            "schema": str(table.schema),
            "record": record,
        }, ensure_ascii=False, default=str, indent=2))


for language, url in FILES.items():
    inspect(language, url)
