import torch
import torch.nn as nn
import numpy as np
from pathlib import Path

DEVICE = (
    "mps" if torch.backends.mps.is_available()
    else "cuda" if torch.cuda.is_available()
    else "cpu"
)


class _LSTMNet(nn.Module):
    def __init__(self, input_size: int, hidden_size: int = 128, num_layers: int = 2, dropout: float = 0.2):
        super().__init__()
        self.lstm = nn.LSTM(
            input_size, hidden_size, num_layers,
            batch_first=True, dropout=dropout if num_layers > 1 else 0.0,
        )
        self.attention = nn.Linear(hidden_size, 1)
        self.fc = nn.Sequential(
            nn.Linear(hidden_size, 64),
            nn.ReLU(),
            nn.Dropout(dropout),
            nn.Linear(64, 1),
            nn.Sigmoid(),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        # x: (batch, seq_len, features)
        out, _ = self.lstm(x)                          # (batch, seq, hidden)
        attn_w = torch.softmax(self.attention(out), dim=1)  # (batch, seq, 1)
        ctx = (out * attn_w).sum(dim=1)                # (batch, hidden)
        return self.fc(ctx).squeeze(-1)                # (batch,)


class LSTMPredictor:
    """
    LSTM price-direction predictor.
    Outputs probability(price UP) in [0, 1].
    """

    def __init__(self, input_size: int, hidden_size: int = 128, num_layers: int = 2):
        self.net = _LSTMNet(input_size, hidden_size, num_layers).to(DEVICE)
        self.input_size = input_size

    def predict_proba(self, sequences: np.ndarray) -> float:
        """sequences: (1, seq_len, features) float32 ndarray"""
        self.net.eval()
        with torch.no_grad():
            x = torch.tensor(sequences, dtype=torch.float32).to(DEVICE)
            prob = self.net(x).item()
        return float(prob)

    def save(self, path: str):
        Path(path).parent.mkdir(parents=True, exist_ok=True)
        torch.save({
            "state_dict": self.net.state_dict(),
            "input_size": self.input_size,
            "hidden_size": self.net.lstm.hidden_size,
            "num_layers": self.net.lstm.num_layers,
        }, path)

    @classmethod
    def load(cls, path: str) -> "LSTMPredictor":
        ckpt = torch.load(path, map_location=DEVICE, weights_only=True)
        model = cls(
            input_size=ckpt["input_size"],
            hidden_size=ckpt["hidden_size"],
            num_layers=ckpt["num_layers"],
        )
        model.net.load_state_dict(ckpt["state_dict"])
        return model
