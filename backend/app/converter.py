import io
import numpy as np
import pandas as pd

async def process_form_data(files, texts):
    files = files or []
    texts = texts or []

    parsed = {
        "files": [],
        "manual_entries": [],
        "overall_start_date": None,
        "overall_end_date": None,
        "file_descriptions": []
    }

    # parse meta texts
    for text in texts:
        if isinstance(text, bytes):
            text = text.decode("utf-8", errors="ignore")
        if text.startswith("File"):
            parsed["file_descriptions"].append(text)
        elif text.startswith("Manual Entry"):
            parsed["manual_entries"].append(text)
        elif text.startswith("Overall Start Date"):
            parsed["overall_start_date"] = text.split(":")[1].strip()
        elif text.startswith("Overall End Date"):
            parsed["overall_end_date"] = text.split(":")[1].strip()

    def detect_header(lines, max_check=20):
        candidates = []
        for idx, line in enumerate(lines[:max_check]):
            fields = [f.strip() for f in line.split(',')]
            if len(fields) > 2 and all(0 < len(f) <= 64 for f in fields):
                candidates.append((idx, len(fields)))
        if candidates:
            return max(candidates, key=lambda x: x[1])[0]
        return None

    for file in files:
        content = await file.read()
        try:
            text = content.decode(errors='ignore')
            lines = text.splitlines()
            header_idx = detect_header(lines)
            additional_info = lines[:header_idx] if header_idx is not None else []
            header = lines[header_idx] if header_idx is not None and header_idx < len(lines) else None
            if header_idx is not None and header is not None:
                header_fields = [h.strip() for h in header.split(",")]
                data_lines = lines[header_idx + 1:]
                cleaned_rows = []
                for line in data_lines:
                    fields = [f.strip() for f in line.split(",")]
                    if len(fields) > len(header_fields):
                        fields = fields[:len(header_fields)-1] + [','.join(fields[len(header_fields)-1:])]
                    elif len(fields) < len(header_fields):
                        fields += [None] * (len(header_fields) - len(fields))
                    cleaned_rows.append(fields)
                df = pd.DataFrame(cleaned_rows, columns=header_fields)
                df = df.replace([np.nan, np.inf, -np.inf], None)
                def clean_value(val):
                    if isinstance(val, float):
                        if np.isnan(val) or np.isinf(val):
                            return None
                    return val
                records = [{k: clean_value(v) for k, v in row.items()} for row in df.to_dict(orient="records")]
                parsed["files"].append({
                    "table": records,
                    "header": header_fields,
                    "additional_info": additional_info
                })
            else:
                parsed["files"].append({"error": "未找到表头，无法解析文件"})
        except Exception as e:
            parsed["files"].append({"error": f"无法解析文件: {str(e)}"})
    return parsed
