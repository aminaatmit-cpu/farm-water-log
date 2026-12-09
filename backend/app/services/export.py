"""Evidence pack: one CSV with the farm, its savings summary and every reading behind it."""
import csv
import io
from datetime import date

from ..models import Farm
from .evidence import append_signature
from .summary import compute_summary

SUMMARY_FIELDS = [
    "status", "baseline_count", "post_count", "baseline_daily", "post_daily",
    "reduction_percent", "reduction_ci_low", "reduction_ci_high", "water_saved_m3", "credits",
]


def build_evidence_csv(farm: Farm) -> str:
    summary = compute_summary(farm.automation_installed_on, farm.readings)
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")

    writer.writerow(["section", "field", "value"])
    writer.writerow(["farm", "name", farm.name])
    writer.writerow(["farm", "owner_name", farm.owner_name])
    writer.writerow(["farm", "area_hectares", farm.area_hectares])
    writer.writerow(["farm", "crop", farm.crop])
    writer.writerow(["farm", "irrigation_type", farm.irrigation_type])
    writer.writerow(["farm", "automation_installed_on", farm.automation_installed_on])
    writer.writerow(["farm", "generated_on", date.today()])
    for field in SUMMARY_FIELDS:
        writer.writerow(["summary", field, summary.get(field, "")])

    writer.writerow([])
    writer.writerow(["reading_date", "volume_m3", "source", "period", "used_in_summary", "flag_reason"])
    for r in farm.readings:
        period = "baseline" if r.reading_date < farm.automation_installed_on else "post"
        writer.writerow([
            r.reading_date, r.volume_m3, r.source, period,
            "no" if r.is_flagged else "yes", r.flag_reason or "",
        ])
    return append_signature(out.getvalue())
