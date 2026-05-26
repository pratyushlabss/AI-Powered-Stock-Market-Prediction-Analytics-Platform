import math
import torch
import torch.nn as nn
import numpy as np
from pathlib import Path

DEVICE = (
    "mps" if torch.backends.mps.is_available()
    else "cuda" if torch.cuda.is_available()
    else "cpu"
)


class _PositionalEncoding(nn.Module):
    def __init__(self, d_model: int, max_len: int = 500):
        super().__init__()
        pe = torch.zeros(max_len, d_model)
        pos = torch.arange(0, max_len).unsqueeze(1).float()
        div = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0) / d_model))
        pe[:, 0::2] = torch.sin(pos * div)
        pe[:, 1::2] = torch.cos(pos * div)
        self.register_buffer("pe", pe.unsqueeze(0))

    def forward(self, x):
        return x + self.pe[:, : x.size(1)]


class _TransformerNet(nn.Module):
    def __init__(self, input_size: int, d_model: int = 64, nhead: int = 4, num_layers: int = 2, dropout: float = 0.1):
        super().__init__()
        self.input_proj = nn.Linear(input_size, d_model)
        self.pos_enc = _PositionalEncoding(d_model)
        encoder_layer = nn.TransformerEncoderLayer(d_model, nhead, dim_feedforward=d_model * 4, dropout=dropout, batch_first=True)
        self.transformer = nn.TransformerEncoder(encoder_layer, num_layers=num_layers)
        self.fc = nn.Sequential(
            nn.Linear(d_model, 32),
            nn.ReLU(),
            nn.Linear(32, 1),
            nn.Sigmoid(),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = self.input_proj(x)
        x = self.pos_enc(x)
        x = self.transformer(x)
        x = x.mean(dim=1)  # mean pooling over sequence
        return self.fc(x).squeeze(-1)


class StockTransformer:
    """
    Transformer price-direction predictor.
    Outputs probability(price UP) in [0, 1].
    """

    def __init__(self, input_size: int, d_model: int = 64, nhead: int = 4, num_layers: int = 2):
        self.net = _TransformerNet(input_size, d_model, nhead, num_layers).to(DEVICE)
        self.input_size = input_size
        self.d_model = d_model
        self.nhead = nhead
        self.num_layers = num_layers

    def predict_proba(self, sequences: np.ndarray) -> float:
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
            "d_model": self.d_model,
            "nhead": self.nhead,
            "num_layers": self.num_layers,
        }, path)

    @classmethod
    def load(cls, path: str) -> "StockTransformer":
        ckpt = torch.load(path, map_location=DEVICE, weights_only=True)
        model = cls(
            input_size=ckpt["input_size"],
            d_model=ckpt["d_model"],
            nhead=ckpt["nhead"],
            num_layers=ckpt["num_layers"],
        )
        model.net.load_state_dict(ckpt["state_dict"])
        return model
