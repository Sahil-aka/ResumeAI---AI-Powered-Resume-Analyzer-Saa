from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import database, models
from . import auth
import razorpay
import os

router = APIRouter(tags=["payment"])

def get_razorpay_client():
    key_id = os.getenv("RAZORPAY_KEY_ID", "")
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "")
    if not key_id or not key_secret or key_id == "rzp_test_YOUR_KEY_ID":
        return None, key_id
    return razorpay.Client(auth=(key_id, key_secret)), key_id

@router.post("/create-order")
async def create_order(
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    if current_user.is_pro:
         return {"message": "You are already a Pro user!"}

    client, key_id = get_razorpay_client()
    if not client:
        raise HTTPException(status_code=500, detail="Razorpay keys not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env")

    amount = 19900  # Amount in paise (199 INR)
    data = { "amount": amount, "currency": "INR", "receipt": f"receipt_{current_user.email}" }
    
    try:
        payment = client.order.create(data=data)
        payment["key_id"] = key_id  # Frontend needs this to open checkout
        return payment
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/verify-payment")
async def verify_payment(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    razorpay_signature: str,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(database.get_db)
):
    client, _ = get_razorpay_client()
    if not client:
        raise HTTPException(status_code=500, detail="Razorpay not configured")

    params_dict = {
        'razorpay_order_id': razorpay_order_id,
        'razorpay_payment_id': razorpay_payment_id,
        'razorpay_signature': razorpay_signature
    }

    try:
        client.utility.verify_payment_signature(params_dict)
        # Payment successful, upgrade user
        current_user.is_pro = True
        db.commit()
        return {"status": "success", "message": "Payment verified and User upgraded to Pro!"}
    except razorpay.errors.SignatureVerificationError:
        raise HTTPException(status_code=400, detail="Payment verification failed")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
