
import streamlit as st
import joblib
import pandas as pd
from sklearn.preprocessing import LabelEncoder

# Load the trained model
model = joblib.load('"C:\Users\Kiran R\Desktop\loan apporval\random_forest_model .pkl"')

st.title('Loan Approval Prediction')

# Add input fields for the features
loan_id = st.number_input('Loan ID', min_value=1)
no_of_dependents = st.number_input('Number of Dependents', min_value=0)
education = st.selectbox('Education', ['Graduate', 'Not Graduate'])
self_employed = st.selectbox('Self Employed', ['Yes', 'No'])
income_annum = st.number_input('Annual Income', min_value=0)
loan_amount = st.number_input('Loan Amount', min_value=0)
loan_term = st.number_input('Loan Term (in years)', min_value=1)
cibil_score = st.number_input('CIBIL Score', min_value=300, max_value=900)
residential_assets_value = st.number_input('Residential Assets Value', min_value=0)
commercial_assets_value = st.number_input('Commercial Assets Value', min_value=0)
luxury_assets_value = st.number_input('Luxury Assets Value', min_value=0)
bank_asset_value = st.number_input('Bank Asset Value', min_value=0)

# Preprocess the input data
data = {
    'loan_id': loan_id,
    'no_of_dependents': no_of_dependents,
    'education': education,
    'self_employed': self_employed,
    'income_annum': income_annum,
    'loan_amount': loan_amount,
    'loan_term': loan_term,
    'cibil_score': cibil_score,
    'residential_assets_value': residential_assets_value,
    'commercial_assets_value': commercial_assets_value,
    'luxury_assets_value': luxury_assets_value,
    'bank_asset_value': bank_asset_value
}

input_df = pd.DataFrame([data])

# Apply the same preprocessing steps as in the notebook
le = LabelEncoder()
input_df['education'] = le.fit_transform(input_df['education'])
input_df['self_employed'] = le.fit_transform(input_df['self_employed'])

input_df['movevable_assets'] = input_df['luxury_assets_value'] + input_df['bank_asset_value']
input_df['immuvable_assets'] = input_df['residential_assets_value'] + input_df['commercial_assets_value']
input_df = input_df.drop(columns=['luxury_assets_value', 'bank_asset_value', 'residential_assets_value', 'commercial_assets_value'])

# Make a prediction
if st.button('Predict Loan Status'):
    prediction = model.predict(input_df)

    if prediction[0] == 0:
        st.success('Loan Approved')
    else:
        st.error('Loan Rejected')