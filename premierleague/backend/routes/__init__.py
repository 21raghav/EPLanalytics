from .health import router as health_router
from .matches import router as matches_router
from .predictions import router as predictions_router
from .teams import router as teams_router
from .players import router as players_router

all_routers = [
    health_router,
    matches_router,
    predictions_router,
    teams_router,
    players_router,
]
