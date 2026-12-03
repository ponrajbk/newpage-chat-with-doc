# Machine Learning (ML)

## Overview
Machine Learning (ML) is a subfield of Artificial Intelligence in which algorithms learn statistical patterns from historical data to make predictions or decisions without being explicitly programmed for every rule.

## Learning Paradigms
1. **Supervised Learning**
   - Trained on labeled `(input, target)` pairs.
   - **Classification**: Predicting discrete categories (e.g., fraud vs. legitimate, intent routing).
   - **Regression**: Predicting continuous values (e.g., demand forecasting, latency estimation).
2. **Unsupervised Learning**
   - Discovers structure in unlabeled data.
   - Includes **clustering** (k-means, HDBSCAN), **dimensionality reduction** (PCA, UMAP), and **anomaly detection**.
3. **Reinforcement Learning (RL)**
   - An agent learns a policy by interacting with an environment and maximizing cumulative reward.
   - **RLHF (Reinforcement Learning from Human Feedback)** and **DPO (Direct Preference Optimization)** align modern LLMs with human helpfulness and safety preferences.

## Typical ML Lifecycle
1. **Problem Framing & Metric Selection**: Define business objective and offline/online metrics (precision, recall, F1, RMSE, ROC-AUC).
2. **Data Collection & Feature Engineering**: Clean missing values, split train/validation/test sets without data leakage.
3. **Model Training & Validation**: Compare simple baselines (logistic regression, XGBoost) before adopting heavier neural models.
4. **Deployment & Monitoring**: Track data drift, concept drift, latency, and calibration over time.

## Embeddings & Vector Similarity
In modern search and RAG pipelines, **embedding models** map text or images into dense floating-point vectors (e.g., `1024` dimensions). Semantic similarity is measured using **cosine similarity**, **dot product**, or **Euclidean distance**.
