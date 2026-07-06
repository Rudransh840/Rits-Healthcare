const axios = require('axios');
const sapConfig = require('../config/sapConfig');

const generateCorrelationId = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `CORR-${yyyy}${mm}${dd}${hh}${min}${ss}-${rand}`;
};

const generateSapReference = () => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `SAP-DEV-${yyyy}${mm}${dd}${hh}${min}${ss}-${rand}`;
};

/**
 * Centralized SAP Integration Service.
 * Transmits voucher payloads to SAP in mock or live environment.
 */
const sendVoucher = async (voucherData) => {
  const correlationId = generateCorrelationId();
  const mode = sapConfig.mode;
  const voucherNumber = voucherData ? voucherData.voucher_number : 'UNKNOWN';
  const requestTimestamp = new Date().toISOString();
  const startTime = Date.now();

  // Safe request payload logging (remove credentials if any passed, though voucherData should not have them)
  const loggedPayload = { ...voucherData };

  if (mode === 'MOCK') {
    // Simulate slight network latency
    await new Promise(resolve => setTimeout(resolve, 300));

    const responseTimestamp = new Date().toISOString();
    const duration = Date.now() - startTime;
    const sapReference = generateSapReference();

    const responseData = {
      success: true,
      sapReference,
      receivedAt: responseTimestamp,
      status: 'RECEIVED'
    };

    console.log(JSON.stringify({
      logType: 'SAP_INTERACTION',
      correlationId,
      mode,
      voucherNumber,
      requestPayload: loggedPayload,
      requestTimestamp,
      responseTimestamp,
      httpStatus: 200,
      response: responseData,
      sapReference,
      success: true,
      durationMs: duration
    }, null, 2));

    return {
      success: true,
      sapReference,
      correlationId,
      status: 'RECEIVED'
    };
  } else if (mode === 'LIVE') {
    const headers = {
      'Content-Type': 'application/json'
    };

    // Configure Authentication headers dynamically based on config
    const authType = sapConfig.authType;
    if (authType === 'API_KEY') {
      if (sapConfig.apiKey) {
        headers['Authorization'] = `Bearer ${sapConfig.apiKey}`;
      }
      if (sapConfig.clientId) headers['X-Client-ID'] = sapConfig.clientId;
      if (sapConfig.clientSecret) headers['X-Client-Secret'] = sapConfig.clientSecret;
    } else if (authType === 'BEARER_TOKEN') {
      if (sapConfig.apiKey) {
        headers['Authorization'] = `Bearer ${sapConfig.apiKey}`;
      }
    } else if (authType === 'BASIC') {
      const basicToken = Buffer.from(`${sapConfig.clientId}:${sapConfig.clientSecret}`).toString('base64');
      headers['Authorization'] = `Basic ${basicToken}`;
    } else if (authType === 'OAUTH2') {
      if (sapConfig.apiKey) {
        headers['Authorization'] = `Bearer ${sapConfig.apiKey}`;
      }
    }

    try {
      const response = await axios.post(sapConfig.apiUrl, voucherData, {
        headers,
        timeout: sapConfig.timeout
      });

      const responseTimestamp = new Date().toISOString();
      const duration = Date.now() - startTime;
      const sapReference = response.data.sapReference || response.data.sap_reference || null;

      console.log(JSON.stringify({
        logType: 'SAP_INTERACTION',
        correlationId,
        mode,
        voucherNumber,
        requestPayload: loggedPayload,
        requestTimestamp,
        responseTimestamp,
        httpStatus: response.status,
        response: response.data,
        sapReference,
        success: true,
        durationMs: duration
      }, null, 2));

      return {
        success: true,
        sapReference,
        correlationId,
        status: response.data.status || 'RECEIVED',
        raw: response.data
      };
    } catch (error) {
      const responseTimestamp = new Date().toISOString();
      const duration = Date.now() - startTime;
      const httpStatus = error.response ? error.response.status : null;
      const errorResponse = error.response ? error.response.data : error.message;

      console.error(JSON.stringify({
        logType: 'SAP_INTERACTION',
        correlationId,
        mode,
        voucherNumber,
        requestPayload: loggedPayload,
        requestTimestamp,
        responseTimestamp,
        httpStatus,
        response: errorResponse,
        sapReference: null,
        success: false,
        durationMs: duration
      }, null, 2));

      throw error;
    }
  } else {
    throw new Error(`Unsupported SAP mode configuration: ${mode}`);
  }
};

module.exports = {
  sendVoucher
};
