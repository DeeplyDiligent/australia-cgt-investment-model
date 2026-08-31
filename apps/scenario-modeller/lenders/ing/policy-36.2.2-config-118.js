// Generated clean policy data from the verified ING 36.2.2 / config 118 snapshot.
// Formulas live in serviceability.js; this file contains policy values only.
export const ING_POLICY = {
  "id": "ING-AU-36.2.2-live-118",
  "calculatorBuild": "36.2.2",
  "configVersion": 118,
  "sourceConfigSha256": "16c064983397f85081e6e5c12277750d5f5994c63582002ababf7f3f249ae977",
  "snapshotDate": "2026-08-16",
  "serviceability": {
    "minimumLoanAmount": 20000,
    "maximumLoanAmount": 10000000,
    "incomeServiceabilityAmount": 0.08333333,
    "rentalIncomeCap": 0.5,
    "includeStudentLoanInDti": false,
    "productMaxLvr": 0.95
  },
  "dti": {
    "useDtiLvrLookup": true,
    "incomeType": "gross",
    "showDtiMessage": true,
    "messages": [
      {
        "minDti": 8,
        "minLvr": 0,
        "maxLvr": 0.8,
        "message": "Maximum DTI is 8 for LVR's <= 80% under ING Policy. "
      },
      {
        "minDti": 6,
        "minLvr": 0.8,
        "maxLvr": 0.95,
        "message": "Maximum DTI is 6 for LVR's > 80% under ING Policy. "
      }
    ],
    "items": [
      {
        "minDti": 0,
        "maxDti": 6,
        "minLvr": 0,
        "maxLvr": 1,
        "surplusIncomeServiceabilityAmt": 0.08333333
      },
      {
        "minDti": 0,
        "maxDti": 8,
        "minLvr": 0,
        "maxLvr": 0.8,
        "surplusIncomeServiceabilityAmt": 0.08333333
      },
      {
        "minDti": 6,
        "maxDti": 8,
        "minLvr": 0.8,
        "maxLvr": 1,
        "surplusIncomeServiceabilityAmt": 9999999
      },
      {
        "minDti": 8,
        "maxDti": 999,
        "minLvr": 0,
        "maxLvr": 1,
        "surplusIncomeServiceabilityAmt": 9999999
      }
    ]
  },
  "livingExpense": {
    "expenseValueFreq": "week",
    "incomeRangeMaxCompare": "<",
    "hemNote": "2025 Q4 HEM",
    "regionExpenses": [
      {
        "id": "Australia (non-remote)",
        "incomeRangesAligned": [
          {
            "to": 27000,
            "joint": [
              685.75,
              852.41,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              471.69,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 41000,
            "joint": [
              685.75,
              852.41,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              471.69,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 54000,
            "joint": [
              685.75,
              852.41,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              471.69,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 68000,
            "joint": [
              685.75,
              852.41,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              471.69,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 82000,
            "joint": [
              707.15,
              852.41,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              471.69,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 109000,
            "joint": [
              767.25,
              863.23,
              1019.07,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              479.57,
              638.35,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 136000,
            "joint": [
              854.54,
              950.44,
              1029.08,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              566.02,
              666.11,
              805.01,
              971.67,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 163000,
            "joint": [
              928.63,
              1024.46,
              1103.39,
              1185.73,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              639.4,
              739.03,
              857.79,
              976.54,
              1138.33
            ],
            "singleExtra": -1
          },
          {
            "to": 191000,
            "joint": [
              1017.64,
              1113.39,
              1192.66,
              1259.69,
              1352.39
            ],
            "jointExtra": -1,
            "single": [
              727.56,
              826.64,
              945.46,
              1064.27,
              1183.09
            ],
            "singleExtra": -1
          },
          {
            "to": 218000,
            "joint": [
              1064.77,
              1160.47,
              1239.93,
              1307.12,
              1374.3
            ],
            "jointExtra": -1,
            "single": [
              774.23,
              873.03,
              991.87,
              1110.72,
              1229.57
            ],
            "singleExtra": -1
          },
          {
            "to": 272000,
            "joint": [
              1119.87,
              1215.52,
              1295.19,
              1362.56,
              1429.94
            ],
            "jointExtra": -1,
            "single": [
              828.8,
              927.25,
              1046.14,
              1165.02,
              1283.91
            ],
            "singleExtra": -1
          },
          {
            "to": 341000,
            "joint": [
              1251.44,
              1346.97,
              1427.15,
              1494.97,
              1562.8
            ],
            "jointExtra": -1,
            "single": [
              959.11,
              1056.75,
              1175.73,
              1294.71,
              1413.68
            ],
            "singleExtra": -1
          },
          {
            "to": 409000,
            "joint": [
              1406.97,
              1502.35,
              1583.14,
              1651.49,
              1719.85
            ],
            "jointExtra": -1,
            "single": [
              1113.14,
              1209.83,
              1328.91,
              1448,
              1567.08
            ],
            "singleExtra": -1
          },
          {
            "to": 681000,
            "joint": [
              1444.04,
              1539.39,
              1620.32,
              1688.8,
              1757.28
            ],
            "jointExtra": -1,
            "single": [
              1149.86,
              1246.31,
              1365.42,
              1484.53,
              1603.64
            ],
            "singleExtra": -1
          }
        ]
      },
      {
        "id": "Australia (remote)",
        "incomeRangesAligned": [
          {
            "to": 27000,
            "joint": [
              788.61,
              980.27,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              542.44,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 41000,
            "joint": [
              788.61,
              980.27,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              542.44,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 54000,
            "joint": [
              788.61,
              980.27,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              542.44,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 68000,
            "joint": [
              788.61,
              980.27,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              542.44,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 82000,
            "joint": [
              813.22,
              980.27,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              542.44,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 109000,
            "joint": [
              882.34,
              992.72,
              1171.93,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              551.51,
              734.1,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 136000,
            "joint": [
              982.72,
              1093.01,
              1183.44,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              650.92,
              766.03,
              925.76,
              1117.42,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 163000,
            "joint": [
              1067.92,
              1178.13,
              1268.9,
              1363.59,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              735.31,
              849.89,
              986.46,
              1123.02,
              1309.08
            ],
            "singleExtra": -1
          },
          {
            "to": 191000,
            "joint": [
              1170.29,
              1280.4,
              1371.56,
              1448.64,
              1555.25
            ],
            "jointExtra": -1,
            "single": [
              836.69,
              950.64,
              1087.28,
              1223.91,
              1360.55
            ],
            "singleExtra": -1
          },
          {
            "to": 218000,
            "joint": [
              1224.49,
              1334.54,
              1425.92,
              1503.18,
              1580.45
            ],
            "jointExtra": -1,
            "single": [
              890.36,
              1003.98,
              1140.66,
              1277.33,
              1414.01
            ],
            "singleExtra": -1
          },
          {
            "to": 272000,
            "joint": [
              1287.85,
              1397.84,
              1489.47,
              1566.95,
              1644.43
            ],
            "jointExtra": -1,
            "single": [
              953.12,
              1066.34,
              1203.06,
              1339.78,
              1476.5
            ],
            "singleExtra": -1
          },
          {
            "to": 341000,
            "joint": [
              1439.16,
              1549.01,
              1641.22,
              1719.22,
              1797.22
            ],
            "jointExtra": -1,
            "single": [
              1102.97,
              1215.26,
              1352.09,
              1488.91,
              1625.73
            ],
            "singleExtra": -1
          },
          {
            "to": 409000,
            "joint": [
              1618.02,
              1727.7,
              1820.61,
              1899.22,
              1977.82
            ],
            "jointExtra": -1,
            "single": [
              1280.11,
              1391.3,
              1528.25,
              1665.2,
              1802.14
            ],
            "singleExtra": -1
          },
          {
            "to": 681000,
            "joint": [
              1660.65,
              1770.29,
              1863.37,
              1942.12,
              2020.87
            ],
            "jointExtra": -1,
            "single": [
              1322.34,
              1433.26,
              1570.24,
              1707.21,
              1844.19
            ],
            "singleExtra": -1
          }
        ]
      }
    ],
    "regionalMappings": [
      {
        "id": "non-remote",
        "label": "Non-Remote",
        "regionId": "Australia (non-remote)"
      },
      {
        "id": "remote",
        "label": "Remote",
        "regionId": "Australia (remote)"
      }
    ],
    "postcodeRegionalMappings": [
      {
        "regionalMappingId": "remote",
        "postcodes": [
          "2831",
          "2832",
          "2834",
          "2835",
          "2836",
          "2838",
          "2839",
          "2840",
          "2878",
          "2879",
          "2880",
          "2898",
          "2899",
          "4454",
          "4465",
          "4467",
          "4468",
          "4470",
          "4472",
          "4474",
          "4477",
          "4478",
          "4479",
          "4480",
          "4481",
          "4482",
          "4486",
          "4488",
          "4489",
          "4490",
          "4491",
          "4492",
          "4493",
          "4702",
          "4721",
          "4722",
          "4724",
          "4725",
          "4726",
          "4727",
          "4728",
          "4730",
          "4731",
          "4732",
          "4733",
          "4735",
          "4736",
          "4809",
          "4816",
          "4820",
          "4821",
          "4822",
          "4823",
          "4824",
          "4825",
          "4828",
          "4829",
          "4830",
          "4849",
          "4871",
          "4872",
          "4874",
          "4875",
          "4876",
          "4890",
          "4891",
          "4892",
          "5440",
          "5607",
          "5650",
          "5651",
          "5652",
          "5653",
          "5654",
          "5655",
          "5660",
          "5661",
          "5670",
          "5671",
          "5680",
          "5690",
          "5701",
          "5713",
          "5715",
          "5717",
          "5719",
          "5720",
          "5722",
          "5723",
          "5724",
          "5725",
          "5730",
          "5731",
          "5732",
          "5733",
          "5734",
          "6337",
          "6346",
          "6348",
          "6355",
          "6356",
          "6359",
          "6429",
          "6430",
          "6431",
          "6434",
          "6436",
          "6437",
          "6438",
          "6440",
          "6443",
          "6445",
          "6447",
          "6450",
          "6452",
          "6532",
          "6537",
          "6612",
          "6630",
          "6635",
          "6638",
          "6639",
          "6640",
          "6642",
          "6646",
          "6701",
          "6705",
          "6707",
          "6710",
          "6712",
          "6714",
          "6716",
          "6718",
          "6721",
          "6722",
          "6725",
          "6728",
          "6740",
          "6743",
          "6751",
          "6753",
          "6754",
          "6758",
          "6760",
          "6762",
          "6765",
          "6770",
          "6798",
          "6799",
          "7255",
          "7256",
          "7257",
          "0872",
          "0885",
          "0822",
          "0852",
          "0854",
          "0862",
          "0880",
          "0860",
          "6530"
        ]
      }
    ],
    "enableHemLinearInterpolation": false,
    "backfillHemExpenseValues": false
  },
  "paygConfig": {
    "atoRounding": 0,
    "useSimpleLookup": true,
    "minMaxConfiguredAs": "annual",
    "taxNote": "FY2026-2027",
    "rates": [
      {
        "min": 0,
        "max": 18200,
        "coeffA": 0,
        "coeffB": 0
      },
      {
        "min": 18200,
        "max": 45000,
        "coeffA": 15,
        "coeffB": 0
      },
      {
        "min": 45000,
        "max": 135000,
        "coeffA": 30,
        "coeffB": 4020
      },
      {
        "min": 135000,
        "max": 190000,
        "coeffA": 37,
        "coeffB": 31020
      },
      {
        "min": 190000,
        "max": 9999999,
        "coeffA": 45,
        "coeffB": 51370
      }
    ]
  },
  "hecs": {
    "financialYear": "2025-2026",
    "rates": [
      {
        "max": 54434.99,
        "rate": "0%"
      },
      {
        "max": 62851,
        "rate": "1%"
      },
      {
        "max": 66621,
        "rate": "2%"
      },
      {
        "max": 70619,
        "rate": "2.5%"
      },
      {
        "max": 74856,
        "rate": "3%"
      },
      {
        "max": 79347,
        "rate": "3.5%"
      },
      {
        "max": 84108,
        "rate": "4%"
      },
      {
        "max": 89155,
        "rate": "4.5%"
      },
      {
        "max": 94504,
        "rate": "5%"
      },
      {
        "max": 100175,
        "rate": "5.5%"
      },
      {
        "max": 106186,
        "rate": "6%"
      },
      {
        "max": 112557,
        "rate": "6.5%"
      },
      {
        "max": 119310,
        "rate": "7%"
      },
      {
        "max": 126468,
        "rate": "7.5%"
      },
      {
        "max": 134057,
        "rate": "8%"
      },
      {
        "max": 142101,
        "rate": "8.5%"
      },
      {
        "max": 150627,
        "rate": "9%"
      },
      {
        "max": 159664,
        "rate": "9.5%"
      },
      {
        "max": 999999999,
        "rate": "10%"
      }
    ],
    "ratesMarginal": [
      {
        "from": 0,
        "base": 0,
        "rate": "0%"
      },
      {
        "from": 67000,
        "base": 0,
        "rate": "15%"
      },
      {
        "from": 125000,
        "base": 8700,
        "rate": "17%"
      },
      {
        "from": 179286,
        "base": 17928.6,
        "rate": "10%"
      }
    ]
  },
  "medicare": {
    "medicareLevyBands": [
      {
        "min": 0,
        "max": 999999999999999,
        "base": 0,
        "pct": 0.02
      }
    ]
  },
  "incomeCategories": {
    "payg": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "OTHER_NONTAXABLE": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "OTHER_TAXABLE": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "variableNonCOVID": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "salaryPackaging": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "CAR_ALLOWANCE": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "FULLY_MAINTAINED_CAR": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "investments": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "trust": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "CHILD_MAINTENANCE": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "PENSION-NONTAXBLE": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "PENSION-TAXBLE": {
      "factor": 0.8,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "VETERANS": {
      "factor": 1,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 1,
      "incomeType": "net",
      "taxed": 0
    },
    "familyTaxBenefit": {
      "factor": 0,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 0,
      "incomeType": "net",
      "taxed": 0
    },
    "otherGovt": {
      "factor": 0,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 0,
      "incomeType": "net",
      "taxed": 0
    },
    "parenting": {
      "factor": 0,
      "hemFactor": 1,
      "hecsFactor": 0,
      "dtiFactor": 0,
      "incomeType": "net",
      "taxed": 0
    },
    "overseas": {
      "factor": 0,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 0,
      "incomeType": "gross",
      "taxed": 1
    },
    "rental/low": {
      "factor": 0.95,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "rental/high": {
      "factor": 0.85,
      "hemFactor": 1,
      "hecsFactor": 1,
      "dtiFactor": 1,
      "incomeType": "gross",
      "taxed": 1
    },
    "rental/hemDeduction": {
      "factor": 0,
      "hemFactor": -1,
      "hecsFactor": 0,
      "dtiFactor": 0,
      "incomeType": "gross",
      "taxed": 0
    }
  },
  "liabilityTypes": {
    "homeLoan": {
      "type": "mortgage",
      "sensitisePeriods": 360,
      "minMonthlyPmt": 0,
      "userRateBuffer": "hlinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": true
    },
    "securedloc": {
      "type": "loc",
      "sensitisePeriods": 360,
      "minMonthlyPmt": 0,
      "userRateBuffer": "locInterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": false
    },
    "unsecuredloc": {
      "type": "loc",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "unsecuredLOCAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "overdraft": {
      "type": "loc",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "overdraftAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "companyOverdraft": {
      "type": "loc",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "companyOverdraftAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "INGpersonal": {
      "type": "personal",
      "sensitisePeriods": 84,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "personal": {
      "type": "personal",
      "sensitisePeriods": 84,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "otherLiability": {
      "type": "personal",
      "sensitisePeriods": 84,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "other": {
      "type": "personal",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "commercialDebt": {
      "type": "personal",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": "blinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": true
    },
    "commercialDebtIOFacility": {
      "type": "personal",
      "sensitisePeriods": 240,
      "minMonthlyPmt": 0,
      "userRateBuffer": "blinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": true,
      "collectIo": false
    },
    "investmentLoan": {
      "type": "mortgage",
      "sensitisePeriods": 360,
      "minMonthlyPmt": 0,
      "userRateBuffer": "hlinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": true
    },
    "securedlocInvestment": {
      "type": "locInvestment",
      "sensitisePeriods": 360,
      "minMonthlyPmt": 0,
      "userRateBuffer": "locInterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": false
    },
    "overdraftInvestment": {
      "type": "loc",
      "sensitisePeriods": 0,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "overdraftAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "commercialDebtInvestment": {
      "type": "comDebt",
      "sensitisePeriods": 240,
      "minMonthlyPmt": 0,
      "userRateBuffer": "blinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": true,
      "collectCurrentRate": true,
      "collectIo": true
    },
    "commercialDebtIOFacilityInvestment": {
      "type": "comDebtIO",
      "sensitisePeriods": 240,
      "minMonthlyPmt": 0,
      "userRateBuffer": "blinterestRateBuffer",
      "outstandingBalanceFactor": 0,
      "collectRemainingTerm": false,
      "collectCurrentRate": true,
      "collectIo": false
    },
    "INGcc": {
      "type": "cc",
      "sensitisePeriods": 36,
      "minMonthlyPmt": 100,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "INGccAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "NonINGcc": {
      "type": "cc",
      "sensitisePeriods": 36,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "ccAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    },
    "companyCC": {
      "type": "cc",
      "sensitisePeriods": 36,
      "minMonthlyPmt": 0,
      "userRateBuffer": 0,
      "outstandingBalanceFactor": "companyCCAssessmentRate",
      "collectRemainingTerm": false,
      "collectCurrentRate": false,
      "collectIo": false
    }
  },
  "rentalHighRiskPostcodes": [
    "2113", "2127", "2150", "2155", "2170", "2762", "2765", "2835", "2880", "3000", "3006", "3008", "3011", "3051", "3128", "3141", "3205", "4413", "4415", "4455", "4615", "4680", "4715", "4716", "4717", "4718", "4719", "4720", "4721", "4722", "4723", "4737", "4741", "4742", "4743", "4744", "4745", "4746", "4804", "4805", "4825", "4874", "5722", "5725", "6225", "6429", "6430", "6432", "6440", "6442", "6713", "6714", "6718", "6720", "6721", "6722", "6728", "6751", "6753", "7467", "7469"
  ],
  "rentalPropertyParameters": [
    {
      "id": "*/highRisk",
      "incomeCategory": "rental/high",
      "expenseFloor": 0.2,
      "expenseMode": "rental",
      "expenseIncomeCategory": "rental/hemDeduction",
      "warnYield": 0.06,
      "warnYieldMessage": "NOTE: The annual rental income of {{ data.annualIncome | ccy }} is a yield of {{ data.annualYield  | percentage }}. This exceeds the maximum of {{data.warnYield | percentage }} which is {{ data.warnAmount | ccy }} rental income."
    },
    {
      "id": "*/*",
      "incomeCategory": "rental/low",
      "expenseFloor": 0.2,
      "expenseMode": "rental",
      "expenseIncomeCategory": "rental/hemDeduction",
      "warnYield": 0.06,
      "warnYieldMessage": "NOTE: The annual rental income of {{ data.annualIncome | ccy }} is a yield of {{ data.annualYield  | percentage }}. This exceeds the maximum of {{data.warnYield | percentage }} which is {{ data.warnAmount | ccy }} rental income."
    }
  ],
  "rates": {
    "hlAssessmentRate": 0.055,
    "blAssessmentRate": 0.075,
    "hlinterestRateBuffer": 0.03,
    "blinterestRateBuffer": 0.015,
    "INGccAssessmentRate": 0.05,
    "ccAssessmentRate": 0.038,
    "companyCCAssessmentRate": 0.025
  }
};
export default ING_POLICY;
