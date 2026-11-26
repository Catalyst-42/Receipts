from datetime import datetime

from fastapi_filter.contrib.sqlalchemy import Filter

from src.transactions.enums import TransactionType
from src.transactions.model import TransactionsOrm


class TransactionsFilters(Filter):
    total__gte: float | None = None
    total__lte: float | None = None
    type__eq: TransactionType | None = None

    order_by: list[str] | None = None

    class Constants(Filter.Constants):
        model = TransactionsOrm
        ordering_field_name = "order_by"
