from .health import router as health_router
from .predictions import router as predictions_router

all_routers = [health_router, predictions_router]
