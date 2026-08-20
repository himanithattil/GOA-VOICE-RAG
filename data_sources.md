# Data Sources

## AI4Bharat MSMARCO-XI

The live knowledge base uses a compact, real subset of the user-specified [AI4Bharat MSMARCO-XI dataset](https://huggingface.co/datasets/ai4bharat/MSMARCO-XI). The dataset provides translated MS MARCO question-answer records, associated passages, the original English fields, and translation metadata. The repository stores the verified Gujarati and Hindi validation releases as `validation/gujval.parquet` and `validation/hinval.parquet`; English query and answer fields are included in every translated record.

The import uses a small validation subset only, creating one editable source chunk per record and preserving the record language, query ID, answer, and official dataset attribution. The live app now contains six English, six Hindi, and six Gujarati records. This bounded import keeps the Node.js in-memory TF-IDF index fast while the application uses actual MSMARCO-XI content.

## Reference

[1] [AI4Bharat, “MSMARCO-XI Dataset Card”](https://huggingface.co/datasets/ai4bharat/MSMARCO-XI)
