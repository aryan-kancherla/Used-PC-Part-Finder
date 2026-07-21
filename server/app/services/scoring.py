from sqlmodel import Session, select, create_engine
from app.config import DATABASE_URL
from app.models import TrustThreshold, RiskFactor
from app.schemas import UsedListing

engine = create_engine(DATABASE_URL)

def score_trust(listing: UsedListing, category: str) -> dict:
    with Session(engine) as session:
        thresholds = session.exec(select(TrustThreshold).where(TrustThreshold.category == category, TrustThreshold.is_filter == False)).all()

        badges = []
        earned_weight = 0
        total_weight = 0

        for t in thresholds:
            signal = t.signal
            listing_signal_value = None
            if signal == "seller_feedback_percent":
                listing_signal_value = listing.seller_feedback_percent
            elif signal == "seller_sales_count":
                listing_signal_value = listing.seller_sales_count
            elif signal == "has_return_policy":
                listing_signal_value = listing.has_return_policy
            elif signal == "seller_account_age_years":
                listing_signal_value = listing.seller_account_age_years
            
            if listing_signal_value == None:
                continue
            else:
                passed = False
                comparison_operator = t.comparison
                threshold_value = t.value
                if comparison_operator == ">=":
                    if float(listing_signal_value) >= float(threshold_value):
                        earned_weight = earned_weight + t.weight
                        passed = True
                    badges.append({
                        "signal": signal,
                        "passed": passed,
                        "threshold": float(threshold_value),
                        "actual": float(listing_signal_value)
                    })
                elif comparison_operator == "==":
                    expected = threshold_value == "true"
                    if listing_signal_value == expected:
                        earned_weight = earned_weight + t.weight
                        passed = True
                    badges.append({
                        "signal": signal,
                        "passed": passed,
                        "threshold": expected,
                        "actual": listing_signal_value
                    })
                
                total_weight = total_weight + t.weight
                
        

        

        score = 0
        if total_weight > 0:
            score = earned_weight / total_weight
        

        return {"score": score, "badges": badges}

def get_risk_factors(category: str) -> dict:
    with Session(engine) as session:
        risk_factor_rows = session.exec(select(RiskFactor).where(RiskFactor.category==category)).all()

        risk_factor_list = []
        for risk_factor_object in risk_factor_rows:
            risk_factor_list.append({
                "category": risk_factor_object.category,
                "risk_description": risk_factor_object.risk_description,
                "seller_question": risk_factor_object.seller_question
            })

        
        return {"risk_factors": risk_factor_list}
        


        

"""id: int | None = Field(default = None, primary_key = True)
    category: str
    risk_description: str
    seller_question: str | None = None"""