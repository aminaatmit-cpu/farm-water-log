from fastapi import APIRouter, File, UploadFile

from ..schemas import VerifyResult
from ..services.evidence import verify

router = APIRouter(prefix="/evidence", tags=["evidence"])


@router.post("/verify", response_model=VerifyResult)
def verify_evidence(file: UploadFile = File(...)):
    return verify(file.file.read())
