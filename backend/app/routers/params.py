"""Parameter types shared by the routers."""
from typing import Annotated

from fastapi import Path

# The id of a database row taken from the URL. Larger numbers cannot be stored, so they get a 422.
RecordId = Annotated[int, Path(le=2**63 - 1)]
