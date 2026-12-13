from typing import Annotated

from fastapi import Depends, Path, Query
from fastapi.routing import APIRouter

from src.core.schemas import ErrorResponse
from src.transactions.dependencies import get_transactions_service
from src.transactions.schemas import (
    Transaction,
    TransactionId,
    TransactionRequest,
    TransactionsStats,
)
from src.transactions.service import TransactionsService
from src.users.dependencies import get_user
from src.users.schemas import User

router = APIRouter(prefix="/transactions", tags=["Transactions"])


@router.get("/stats", response_model=TransactionsStats)
async def get_transactions_stats(
    transactions_service: TransactionsService = Depends(get_transactions_service),
) -> TransactionsStats:
    return await transactions_service.get_stats()


@router.get(
    "/{transaction_id}",
    response_model=Transaction,
    responses={404: {"model": ErrorResponse, "description": "Transaction not found"}},
)
async def get_transaction_by_id(
    request: Annotated[TransactionId, Path()],
    transactions_service: TransactionsService = Depends(get_transactions_service),
) -> Transaction:
    """Returns transaction info by its unique id"""
    return await transactions_service.get_by_id(request.transaction_id)


@router.delete(
    "/{transaction_id}",
    response_model=Transaction,
    responses={404: {"model": ErrorResponse, "description": "Transaction not found"}},
)
async def delete_transaction_by_id(
    request: Annotated[TransactionId, Path()],
    user: User = Depends(get_user),
    transactions_service: TransactionsService = Depends(get_transactions_service),
) -> Transaction:
    """Deletes and returns transaction by its unique id"""
    return await transactions_service.delete(user, request.transaction_id)


@router.post(
    "/",
    response_model=Transaction,
    responses={
        409: {
            "model": ErrorResponse,
            "description": "Receipt already registered for this user",
        }
    },
)
async def create_transaction(
    request: Annotated[TransactionRequest, Query()],
    user: User = Depends(get_user),
    transactions_service: TransactionsService = Depends(get_transactions_service),
) -> Transaction:
    """Creates new transaction with or without a receipt"""
    return await transactions_service.create(
        user.id,
        request.occurred_at,
        request.total,
        request.type,
        request.note,
    )
