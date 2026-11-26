from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi_pagination import add_pagination

from src.auth.router import router as auth_router
from src.config import settings
from src.core.middleware import ProcessTimeMiddleware
from src.core.router import router as core_router
from src.crpt.admin_router import router as crpt_admin_router
from src.crpt.router import router as crpt_router
from src.items.admin_router import router as items_admin_router
from src.items.router import router as items_router
from src.measures.router import router as measures_router
from src.nds.router import router as nds_router
from src.operators.admin_router import router as operators_admin_router
from src.operators.router import router as operators_router
from src.payments.router import router as payments_router
from src.products.router import router as products_router
from src.receipts.admin_router import router as receipts_admin_router
from src.receipts.router import router as receipts_router
from src.registry.router import router as registry_router
from src.retailers.admin_router import router as retailers_admin_router
from src.retailers.router import router as retailers_router
from src.shops.admin_router import router as shops_admin_router
from src.shops.router import router as shops_router
from src.users.router import router as users_router
from src.transactions.router import router as transactions_router

app = FastAPI(title=settings.app_name, version="1.0.0")
add_pagination(app)

# Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(
    ProcessTimeMiddleware,
)

# Redirect
if settings.ssl_keyfile and settings.ssl_certfile:
    app.add_middleware(HTTPSRedirectMiddleware)

# Static
app.mount("/static", StaticFiles(directory="static"), name="static")
app.include_router(core_router)

# Admin
app.include_router(crpt_admin_router)
app.include_router(receipts_admin_router)
app.include_router(items_admin_router)
app.include_router(retailers_admin_router)
app.include_router(shops_admin_router)
app.include_router(operators_admin_router)

# Users
app.include_router(auth_router)
app.include_router(users_router)

# Core
app.include_router(registry_router)
app.include_router(crpt_router)

# Receipts
app.include_router(receipts_router)
app.include_router(items_router)

# Transactions
app.include_router(transactions_router)

# Retailers
app.include_router(retailers_router)
app.include_router(shops_router)
app.include_router(operators_router)

# Directories
app.include_router(measures_router)
app.include_router(nds_router)
app.include_router(payments_router)
app.include_router(products_router)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        ssl_keyfile=settings.ssl_keyfile,
        ssl_certfile=settings.ssl_certfile,
        reload=settings.debug,
    )
