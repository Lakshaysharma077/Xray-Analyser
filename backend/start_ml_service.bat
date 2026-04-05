@echo off
:: Start the Python ML microservice for XrayAI
:: Run this from the backend\ folder

set PYTHONPATH=%~dp0python_ml
set ML_PORT=5001
set MODEL_PATH=%~dp0python_ml\covid_densenet_complete_model.pth

cd /d "%~dp0python_ml"
echo Starting XrayAI ML Service on port %ML_PORT%...
python app.py
