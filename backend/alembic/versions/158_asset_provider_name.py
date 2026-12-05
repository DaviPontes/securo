"""asset provider_name: the name a sync source last reported for a holding

Revision ID: 158
Revises: 157
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "158"
down_revision: Union[str, None] = "157"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("assets", sa.Column("provider_name", sa.String(255), nullable=True))
    # Until now every sync overwrote a synced asset's name, so the name it
    # holds is the one its source last reported.
    op.execute(
        "UPDATE assets SET provider_name = name "
        "WHERE source <> 'manual' AND external_id IS NOT NULL"
    )


def downgrade() -> None:
    op.drop_column("assets", "provider_name")
