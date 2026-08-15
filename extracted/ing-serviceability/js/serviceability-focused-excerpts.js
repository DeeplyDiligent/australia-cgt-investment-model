/* ===== key summary / pass-fail | original pretty lines 21155-21321 ===== */
        class W {
          static calculateKeySummaryValues(e, t, n, r, i, s, o) {
            const a = r.getById("annual"),
              l = r.getById("month"),
              c = t.applicantSummary.monthlyIncome,
              p = t.expenseResult,
              d = t.ndi,
              u = e.financialBreakdownFrequency,
              m = e.loanLiabilityGroups,
              h = H(m),
              g = W._getKeySummaryMonthly(c, p, t, l, h),
              y = this._summaryToFreq(g, l, a),
              v = D(t);
            ((y.income = D(t)),
              (g.income = (0, f.A)(v, (e) =>
                $.$Z.convertToFrequency(e, a, l),
              )));
            const w = t.ndi.newCommitmentDetails,
              _ = o.studentLoans.includeStudentLoanInDti,
              M = W._getDtiModel(s.incomeType, y, p, w, _),
              R = W._getNsiModel(g, d),
              S = W._getBorrowingPowerKeySummary(t),
              x = b.z.finiteOrElse(
                d.netDisposableIncome / g.totalProposedLoanSensitised,
                1,
              ),
              A = {
                netDisposableIncome: d.netDisposableIncome,
                totalProposedLoanSensitised: g.totalProposedLoanSensitised,
                debtServicingRatio: x,
              },
              I = t.dtiResult.surplusIncomeServiceabilityAmt,
              L = g.netSurplusIncomeFactorAdjusted - I,
              E = L < g.totalProposedLoanSensitised,
              P = W.checkUnsuitableResult(e, t, o),
              T = E || P,
              F = C(g),
              O = C(y),
              k = {
                monthlySummary: F,
                annualSummary: O,
                debtToIncome: M,
                netSurplusIncome: R,
                debtServicing: A,
                unsuitable: T,
                borrowingPower: S,
              },
              V = B(p, c, k.monthlySummary.ongoingLiabilities, n),
              N = U(i, u, V, r, k, d),
              q = { ...k, financialBreakdown: N };
            return q;
          }
          static checkUnsuitableResult(e, t, n) {
            const r = n.proposedLoans.treatProposedLoanErrorAsFailure;
            let i = !0;
            if (r) {
              const t = e.runtimeProposedLoans.every((e) => {
                const t = e.rpyViewModel.appResultModel.validity.isValid;
                return t;
              });
              i = i && t;
            }
            const s = i;
            let o = !s;
            return o;
          }
          static _getDtiModel(e, t, n, r, i) {
            let s = 0;
            "gross" === e
              ? (s = t.totalGrossIncomeDtiFactorAdjusted)
              : "net" === e && (s = t.totalNetIncomeFactorAdjusted);
            const o = i ? n.totalHecsLiabilities : 0,
              a = n.creditCardLimit + n.totalOngoingLiabilities + o,
              l = r.propertyValue,
              c = r.principal,
              p = r.lvr,
              d = a + c;
            let u = 0;
            0 !== s && ((u = d / s), (u = b.z.roundTo(u, 7)));
            const m = {
              incomeType: e,
              totalIncomeFactorAdjusted: s,
              totalOngoingBalanceDebt: a,
              totalProposedLoanPropertyValue: l,
              totalProposedLoanBalanceDebt: c,
              totalProposedLoanLvr: p,
              totalDebts: d,
              debtToIncomeRatio: u,
            };
            return m;
          }
          static _getNsiModel(e, t) {
            const n = e.totalLivingExpenses + t.totalCommitments,
              r = e.totalNetIncomeFactorAdjusted;
            let i = 0;
            r > 0 && (i = n / r);
            const s = {
              totalExpenses: n,
              totalNetIncomeFactorAdjusted: r,
              netSurplusIncomeRatio: i,
            };
            return s;
          }
          static _getBorrowingPowerKeySummary(e) {
            const t = {
              sensitisedRate:
                e.bpScenarioRates.sensitisedRateResult.sensitisedRate,
              nsiMax: e.nsiMaxBp,
              max: e.borrowingPowerMaximum,
              remain: e.borrowingPowerRemain,
            };
            return t;
          }
          static _getKeySummaryMonthly(e, t, n, r, i) {
            const s = n.serviceableIncomeBase,
              o = t.totalProposedLoanSensitisedMonthly,
              a = s - o,
              l = {
                frequency: r,
                grossPaygIncome: e.grossPaygIncome,
                factorAdjustedOtherIncome: e.factorAdjustedOtherIncome,
                factorAdjustedRentalIncome: e.factorAdjustedRentalIncome,
                factorAdjustedSelfEmploymentIncome:
                  e.factorAdjustedSelfEmploymentIncome,
                totalTaxPaid: e.taxExpenseFactored,
                totalStudentLoanExpenses: e.studentLoanExpense,
                totalNetIncomeFactorAdjusted: e.totalNetIncomeFactorAdjusted,
                totalGrossIncomeHemFactorAdjusted:
                  e.totalGrossIncomeHemFactorAdjusted,
                totalGrossIncomeHecsFactorAdjusted:
                  e.totalGrossIncomeHecsFactorAdjusted,
                totalGrossIncomeDtiFactorAdjusted:
                  e.totalGrossIncomeDtiFactorAdjusted,
                totalLivingExpenses: t.livingExpenseSensitisedMonthly,
                totalLivingExpenseHemBase: t.livingExpenseCalculatedMonthly,
                totalProposedLoanSensitised: o,
                totalRentalExpenseSensitised:
                  t.totalRentalExpenseSensitisedMonthly,
                totalExpenses: t.expenseTotalMonthly,
                proposedConstructionLoanBuffer:
                  t.proposedConstructionLoanBuffer,
                netSurplusIncomeFactorAdjusted: s,
                remainingSurplusIncome: a,
                expenseNonDiscretionarySensitised:
                  t._livingExpenseSensitisedNonDiscretionaryMonthly,
                expenseNonDiscretionaryDeclared: t.livingExpenseCustomerMonthly,
                expenseDiscretionarySensitised:
                  t.livingExpenseDiscretionaryMonthly,
                expenseDiscretionaryDeclared:
                  t.livingExpenseDiscretionaryDisplayMonthly,
                income: new m.OEf(),
                ongoingLiabilities: i,
              };
            return l;
          }
          static _summaryToFreq(e, t, n) {
            const r = (0, f.A)(e.income, c),
              i = (0, f.A)(e.ongoingLiabilities, c),
              s = (0, v.A)(e, (e) => "number" === typeof e),
              o = (0, f.A)(s, c),
              a = { ...o, frequency: n, income: r, ongoingLiabilities: i },
              l = (0, w.A)(new m.WRO(), e, a);
            return l;
            function c(e) {
              return $.$Z.convertToFrequency(e, t, n);
            }
          }

/* ===== NSI borrowing capacity | original pretty lines 21328-21438 ===== */
        class Z {
          static calculateNsi(e, t) {
            const n = e.map((e) => {
              const n = Z._calculateNsiItem(t, e);
              return n;
            });
            return n;
          }
          static _calculateNsiItem(e, t) {
            const n =
                e.netSurplusIncome -
                e.ongoingDebtExpenses -
                t.surplusIncomeMontlhy,
              r = -(0, J.PV)(e.interestEffRate, e.periods, n),
              i = -(0, J.I4)(e.interestEffRate, e.periods, r),
              s = i + e.ongoingDebtExpenses;
            let o = 0;
            0 != t.targetNsiRatio &&
              ((o = e.netSurplusIncome / t.targetNsiRatio),
              (o -= t.surplusIncomeMontlhy));
            const a = o - s,
              l = -(0, J.PV)(e.interestEffRate, e.periods, a),
              c = r + l,
              p = Math.min(c, t.maxLoanAmount),
              d = e.propertyValue * t.maxLvr,
              u = Math.min(p, d),
              h = -(0, J.I4)(e.interestEffRate, e.periods, u),
              g = h + e.ongoingDebtExpenses;
            let y = 0;
            0 != g &&
              ((y = e.netSurplusIncome / g), (y = Math.round(1e4 * y) / 1e4));
            let f = 0;
            0 != e.propertyValue && (f = u / e.propertyValue);
            const v = t.targetNsiRatio <= y,
              w = f <= t.maxLvr && f >= t.minLvr;
            let b = 0;
            v && w && (b = u);
            const $ = e.netSurplusIncome - g,
              _ = new m.uWb();
            return (
              (_.config = t),
              (_.interimNmi = n),
              (_.interimBorrowingPowerAmount = r),
              (_.sensitizedRepayment = i),
              (_.totalFinancialExpenses = s),
              (_.targetTfe = o),
              (_.adjustExpense = a),
              (_.borrowAdjust = l),
              (_.newCalcMaxBorrow = c),
              (_.maxBorrowing = p),
              (_.bpAmountLimitByLvr = d),
              (_.finalMaxBpAmount = u),
              (_.finalSensitizedRepayment = h),
              (_.finalTfe = g),
              (_.finalNsiRatio = y),
              (_.finalLvr = f),
              (_.validNsi = v),
              (_.validLvr = w),
              (_.maxLoanAmount = b),
              (_.surplusIncomeAmount = $),
              (_.maxBpNsi = y),
              _
            );
          }
          static filterNsiItems(e, t) {
            const n = e.filter((e) => {
              const n = e.purpose.toLowerCase(),
                r = t.has(n);
              return r;
            });
            return n;
          }
          static getNsiScenario(e, t) {
            const n = e.applicantSummary.monthlyIncome,
              r = e.expenseResult,
              i = n.totalNetIncomeFactorAdjusted,
              s = r.livingExpenseSensitisedMonthly,
              o = i - s,
              a =
                r.creditCardRepaymentSensitised +
                r.totalSecuredLoanPmtMonthly +
                r.totalHecsPmtMonthly,
              l = e.bpScenarioRates.borrowingPowerEffInterestRate,
              c = e.bpScenarioRates.borrowingPowerInterestRate,
              p = e.borrowingPowerPeriods,
              d = t.propertyValue,
              u = t.maxLvr,
              m = {
                netIncome: i,
                livingExpenses: s,
                netSurplusIncome: o,
                ongoingDebtExpenses: a,
                propertyValue: d,
                interestRate: c,
                interestEffRate: l,
                periods: p,
                maxLvr: u,
              };
            return m;
          }
          static selectMaxNsi(e, t) {
            const { nsiConfig: n } = e;
            let r = new m.uWb();
            if (n.useNsiRatioLookup) {
              let e = t.filter((e) => e.validLvr && e.validNsi),
                n = (0, K.A)(e, (e) => e.maxLoanAmount);
              n && (r = n);
            }
            return r;
          }
        }

/* ===== calculation orchestration and maximum | original pretty lines 22030-22426 ===== */
      68620(e, t, n) {
        "use strict";
        n.d(t, { R: () => f });
        var r = n(6232),
          i = n(93691),
          s = n(64326),
          o = n(71103),
          a = n(89894),
          l = n(1216),
          c = n(68985),
          p = n(980),
          d = n(49671),
          u = n(37574),
          m = n(17),
          h = n(60501),
          g = n(19637);
        function y() {
          const e = [];
          function t(t) {
            return (n) => {
              const r = n();
              t.a_prevMax != r &&
                e.push({
                  id: t.id,
                  context: t.context,
                  a_prevMax: t.a_prevMax,
                  b_newMax: r,
                });
            };
          }
          const n = { maxPrincipalHistory: e, $trackChange: t };
          return n;
        }
        class f {
          static calculateBorrowingPowerStep1(e, t) {
            const {
                serviceabilityConfig: n,
                proposedLoansService: r,
                negativeGearingService: i,
                rentalPropertyService: s,
              } = e,
              o = t.borrowingRequestModel,
              l = o.runtimeProposedLoans,
              p = h.QP._calcLoans(e, o),
              d = l.flatMap((e) =>
                e.splitLoans.length > 0 ? e.splitLoans : [e],
              );
            (r.calculateProposedLoans(e, l),
              i.calculateProposedLoansNegativeGearing(d));
            const u = i.calculateNegativeGearingResult(p, d);
            i.applyNegativeGearingToApplicants(o, u);
            const m = s.calculateRentalProperties(t),
              g = a.p.calculateTotalIncome(e, m, o, u),
              y = c.e.calculateExpenses(
                e,
                g.applicantSummary.rentalPropertyResults,
                o,
                g,
                p,
              );
            r.summariseProposedLoanTotals(l, y, n);
            const f = r.collectProposedLoansForServicing(
                o.runtimeProposedLoans,
              ),
              v = {
                timestamps: {
                  calculationTime: new Date(),
                  startupTime: t.immutableStartupTimestamp,
                },
                negativeGearing: u,
                ...g,
                expenseResult: y,
                runtimeProposedLoansForServicing: f,
              };
            return v;
          }
          static calculateBorrowingPowerStep2(e, t, n, r) {
            const {
                nsiConfig: i,
                serviceabilityConfig: s,
                frequencyService: o,
              } = e,
              a = f.step1ResultToResultModel(r),
              c = t.borrowingRequestModel.repaymentCalcActivated;
            a.borrowingPowerRequestType = c ? "borrowAmount" : "borrowMax";
            const g = n,
              y = n.repaymentModel,
              v = y,
              w = y,
              b = y,
              $ = y,
              _ = y,
              M = y,
              R = d.G._getServiceabilityPeriods(
                e,
                v,
                a.runtimeProposedLoansForServicing,
              );
            a.borrowingPowerPeriods = R;
            const C = g.calculationModel.productDescriptor;
            a.bpScenarioRates = p.b.calculateBorrowingPowerInterestRate(
              e,
              w,
              C,
              a.runtimeProposedLoansForServicing,
            );
            const S = u.h.calcSavingsCapacityBuffer(e, b, a, R, g);
            ((a.scbResult = S), l.M.calculateServiceableIncome(e, a));
            const x = m.O.getRepaymentInfo(e, t.borrowingRequestModel, $),
              A = m.O.getDtiScenario(e, a, x),
              I = m.O.calculateDti(e, A),
              L = m.O.selectMaxDti(e, I, A);
            ((a.dtiScenario = A), (a.dtiResultList = I), (a.dtiResult = L));
            const E = h.SP.getLoanPurposeSet($.product.id),
              P = m.O.getRepaymentInfo(e, t.borrowingRequestModel, $),
              T = h.HZ.filterNsiItems(i.items, E),
              D = h.HZ.getNsiScenario(a, P),
              F = h.HZ.calculateNsi(T, D),
              O = h.HZ.selectMaxNsi(e, F);
            ((a.nsiScenario = D), (a.nsiResultList = F), (a.nsiResult = O));
            const k = f.calculateBorrowingPowerResult(
                e,
                n,
                a,
                L,
                O,
                C.activeRates,
              ),
              V = f.calculateBorrowingPowerRemain(k, L, s);
            ((a.borrowingPowerMaximum = k.borrowingPowerMaximum),
              (a.principalRequested = k.principalRequested),
              (a.principalResolved = k.principalResolved),
              (a.borrowingPowerSuccess = k.borrowingPowerSuccess),
              (a.borrowingPowerResult = k.borrowingPowerResult),
              (a.nsiMaxBp = k.nsiMaxBp),
              (a.borrowingPowerRemain = V),
              (a._borrowingPowerLegacy = L.hasResult
                ? L._maxBpAmtLegacy
                : a.borrowingPowerMaximum),
              (a._maxPrincipalHistory = k._maxPrincipalHistory),
              f.updateRepaymentInputs(t.borrowingRequestModel, _, a, s));
            const N = f.prepareNdi(M, a, o, s);
            return ((a.ndi = N), a);
          }
          static prepareNdi(e, t = new o.$3(), n, r) {
            const i = t.expenseResult,
              a =
                i.creditCardRepaymentSensitised +
                i.loanExpenseMonthly +
                i.totalSecuredLoanPmtMonthly;
            let l;
            switch (r.calculatorMode) {
              case s.Or.SERVICING:
                l = f._getNdiCommitmentServicing(i);
                break;
              case s.Or.BP:
                l = f._getNdiCommitmentBp(e, n, t);
                break;
              default:
                r.calculatorMode;
                console.error(
                  "[BorrowingPowerUtil.ts] Unexpected mode=",
                  r.calculatorMode,
                );
                break;
            }
            const c = l.pmtResult,
              p = a + c,
              d = i.totalRentalExpenseSensitisedMonthly,
              u = i.livingExpenseSensitisedMonthly,
              m = t.applicantSummary.monthlyIncome.totalNetIncomeFactorAdjusted;
            let h = m - u - d;
            h = Math.max(h, 0);
            let g = 1;
            p > 0 && ((g = h / p), (g = Math.floor(100 * g) / 100));
            const y = h - p,
              v = {
                livingExpenseSensitisedMonthly: u,
                totalNetIncomeFactorAdjusted: m,
                netDisposableIncome: h,
                currentCommitments: a,
                newCommitments: c,
                newCommitmentDetails: l,
                totalCommitments: p,
                remainingDisposableIncome: y,
                ndiRatio: g,
              };
            return v;
          }
          static _getNdiCommitmentServicing(e) {
            const t = {
              propertyValue: e.totalProposedLoanPropertyValue,
              principal: e.totalProposedLoanBalanceDebt,
              lvr: e.totalProposedLoanLvr,
              monthlyFrequency: "",
              interestRate: 0,
              periods: 0,
              pmtResult: e.totalProposedLoanSensitisedMonthly,
            };
            return t;
          }
          static _getNdiCommitmentBp(e, t, n = new o.$3()) {
            const r = e.propertyValue,
              i = e.principal;
            let s = 0;
            r > 0 && ((s = i / r), (s = g.z.roundTo(s, 7)));
            const a = t.getById("month"),
              l = n.bpScenarioRates.borrowingPowerInterestRate,
              c = d.G._pmtFromPrincpal(i, l, e, a),
              p = d.G._getPeriods(e),
              u = {
                propertyValue: r,
                principal: i,
                lvr: s,
                monthlyFrequency: a.id,
                interestRate: l,
                periods: p,
                pmtResult: c,
              };
            return u;
          }
          static updateRepaymentInputs(e, t, n, r) {
            const i = e.updateRepaymentInputsType;
            switch (i) {
              case "updateRepaymentInputs_derived":
                n.borrowingPowerSuccess &&
                  f._updateRepaymentInputs_derived(t, n);
                break;
              case "updateRepaymentInputs_original":
                n.borrowingPowerSuccess &&
                  f._updateRepaymentInputs_default(t, n, r);
                break;
              case "skipRepaymentInputs":
                break;
              default:
                console.error(
                  `(BorrowingPowerUtil.updateRepaymentInputs) unknown type="${i}"`,
                );
                break;
            }
          }
          static _updateRepaymentInputs_derived(e, t) {
            const n = t.principalResolved,
              r = n + e.depositAmount,
              s = e,
              o = {
                propertyValue: r,
                principal: n,
                lvr: 1,
                depositAmount: e.depositAmount,
                depositPercent: e.depositPercent,
                depositPinned: s.depositPinned,
                depositStyle: s.depositStyle,
                derivedValue: s.derivedValue,
                rpyCalculationConfig: s.rpyCalculationConfig,
              };
            (i.h2.calcDependantLoanValue(o),
              (e.propertyValue = o.propertyValue),
              (e.principal = o.principal),
              (e.depositAmount = o.depositAmount),
              (e.depositPercent = o.depositPercent));
          }
          static _updateRepaymentInputs_default(e, t, n) {
            let r = t.borrowingPowerMaximum / n.borrowingPowerToLvrFactor;
            r = Math.ceil(r / n.lvrToNearest) * n.lvrToNearest;
            let i = r - t.borrowingPowerMaximum;
            i = g.z.roundTo(i, 0);
            let s = 0;
            (r > 0 && ((s = i / r), (s = g.z.roundTo(s, 6))),
              (e.propertyValue = r),
              (e.principal = t.borrowingPowerMaximum),
              (e.depositAmount = i),
              (e.depositPercent = s));
          }
          static calculateBorrowingPowerResult(e, t, n, r, i, s) {
            const a = t.repaymentModel,
              { serviceabilityConfig: l } = e,
              { maxPrincipalHistory: c, $trackChange: p } = y(),
              u = d.G._principalFromPmt(
                n.netServiceableIncomeMonthly,
                n.borrowingPowerPeriods,
                n,
              ),
              m = Math.floor(u);
            let h = m;
            if (
              (p({
                id: "netServiceableIncomeMonthly (principalAfterScb)",
                a_prevMax: 0,
                context: {
                  netServiceableIncomeMonthly: n.netServiceableIncomeMonthly,
                },
              })(() => h),
              r.hasResult)
            ) {
              let e = r.maxLoanAmount;
              p({
                id: "maxLoanAmountDti",
                a_prevMax: h,
                context: { dtiResult: r, maxLoanAmountDti: e },
              })(() => ((h = Math.min(h, e)), h));
            }
            let g = i.maxLoanAmount;
            (g > 0 &&
              p({
                id: "nsiResult",
                a_prevMax: h,
                context: { nsiResult: i, maxLoanAmount: i.maxLoanAmount },
              })(() => ((h = Math.min(h, g)), h)),
              p({
                id: "serviceabilityConfig.maximumLoanAmount",
                a_prevMax: h,
                context: { maximumLoanAmount: l.maximumLoanAmount },
              })(() => ((h = this._clampToMax(h, l.maximumLoanAmount)), h)));
            const v = s[0].loanRange;
            (p({
              id: "serviceabilityConfig.bpMaxFromProductLimits",
              a_prevMax: h,
              context: { rateLoanRange: v },
            })(
              () => (
                l.bpMaxFromProductLimits && (h = this._clampToMax(h, v.max)),
                h
              ),
            ),
              p({
                id: "serviceabilityConfig.roundDownToLast",
                a_prevMax: h,
                context: { roundDownToLast: l.roundDownToLast },
              })(() => ((h = this._roundDown(h, l)), h)));
            const w = t.appResultModel.repaymentResultModel.loanResults,
              b = w.principal - w.principalExcludingFees;
            b > 0 &&
              p({
                id: "subtractCapitalisedFees",
                a_prevMax: h,
                context: { capitalisedFees: b },
              })(() => ((h = Math.max(h - b, 0)), h));
            let $ = o.w$.no,
              _ = !1,
              M = l.minimumLoanAmount;
            l.bpMaxFromProductLimits && (M = v.min);
            const R = n.borrowingPowerRequestType,
              C = "borrowMax" === R,
              S = C ? h : a.principal,
              x = Math.min(h, S),
              A = !f.CHECK_REQUESTED_PRINCIPAL_SATISFIES_RATE_MINIMUM || S >= M,
              I = h >= M;
            A && I
              ? h >= S
                ? (($ = o.w$.yes), (_ = !0))
                : (($ = o.w$.upToValue), (_ = !0))
              : h > 0 && (($ = o.w$.belowMinimum), (_ = !1));
            const L = {
              borrowingPowerMaximum: h,
              principalRequested: S,
              principalResolved: x,
              borrowingPowerSuccess: _,
              borrowingPowerResult: $,
              nsiMaxBp: m,
              _maxPrincipalHistory: c,
            };
            return L;
          }
          static calculateBorrowingPowerRemain(e, t, n) {
            const r = e.borrowingPowerMaximum;
            let i = 0;
            return (
              (i = n.isServicingMode
                ? t.remainBpFinal
                : r - e.principalRequested),
              (i = Math.max(Math.min(i, r), 0)),
              i
            );
          }
          static _clampToMax(e, t) {
            return (
              (e = Math.max(e, 0)),
              isFinite(t) && t > 0 && (e = Math.min(e, t)),
              e
            );
          }
          static _roundDown(e, t) {
            let n = Math.floor(e / t.roundDownToLast) * t.roundDownToLast;
            return n;
          }
          static forEachApplicant(e, t) {
            t.households.forEach((t) => {
              t.members.forEach(e);
            });
          }
          static step1ResultToResultModel(e) {
            const t = new o.$3();
            return ((0, r.A)(t, e), t);
          }
        }
        f.CHECK_REQUESTED_PRINCIPAL_SATISFIES_RATE_MINIMUM = !1;

/* ===== HEM and HELP | original pretty lines 22428-22600 ===== */
      53547(e, t, n) {
        "use strict";
        n.d(t, { e: () => o });
        var r = n(50791),
          i = n(98394),
          s = n(19637);
        class o {
          static calculateBaseLivingExpenseHem(e, t) {
            const n = o._lookupAllMonthlyLivingExpense(e.incomeSubResult, t),
              r = o._calculateMonthlyLivingExpense(e.incomeSubResult, n);
            return r;
          }
          static calculateBaseLivingExpenseNzDefault(e, t) {
            const { serviceabilityConfig: n } = e,
              {
                minMonthlyExpensePerAdult: r,
                minMonthlyExpensePerChild: i,
                plusMonthlyLivingExpenses: o,
                grossMonthlyIncomeFactor: a,
              } = n.nzLivingExpense,
              l = t.members.length,
              c = t.dependants,
              p = t.incomeSubResult.annualIncomeForSensitisedLookup / 12,
              d = l * r,
              u = c * i,
              m = p * a;
            let h = d + u + m + o;
            h = s.z.roundTo(h, 2);
            const g = {
              numberAdults: l,
              numberChildren: c,
              totalGrossMonthlyIncome: p,
              minMonthlyExpensePerAdult: r,
              minMonthlyExpensePerChild: i,
              grossMonthlyIncomeFactor: a,
              plusMonthlyLivingExpenses: o,
              adultExpense: d,
              childrenExpense: u,
              grossMonthlyIncomeExpense: m,
              totalExpense: h,
            };
            return g;
          }
          static _lookupAllMonthlyLivingExpense(e, t) {
            let n = e.annualIncomeForSensitisedLookup;
            const r = e.applicantList.map((e) => {
              const r = o._getLookup(e, n),
                s = i.a.calculateLivingExpense(
                  r.income,
                  r.applicationType,
                  r.dependants,
                  t,
                );
              return ((e.livingCosts = s), s);
            });
            return r;
          }
          static _calculateMonthlyLivingExpense(e, t) {
            let n = 0,
              i = (0, r.A)(t);
            const s = e.applicantList[0];
            if ("couple" == s.relationshipType.id) {
              let e = i / t.length;
              n = e;
            } else n = i;
            return n;
          }
          static _getLookup(e, t) {
            let n = {};
            return (
              "couple" == e.relationshipType.id
                ? (n.income = t)
                : (n.income = e.annualIncomeForSensitisedLookup),
              (n.income = Math.max(n.income, 0)),
              (n.applicationType = this.relTypeToAppTypeId(
                e.relationshipType.id,
              )),
              (n.dependants = e.dependants),
              (n.postcode = e.postcode),
              n
            );
          }
          static relTypeToAppTypeId(e) {
            let t = { single: "single", couple: "joint", coupleIndiv: "joint" },
              n = "string" === typeof e ? e : e.id,
              r = t[n] || t.single;
            return r;
          }
        }
      },
      76284(e, t, n) {
        "use strict";
        n.d(t, { Z: () => c });
        var r = n(41811),
          i = n(41036);
        class s {
          static calcHecs(e, t) {
            const n = t.rates.find((t) => e <= t.max);
            if (!n)
              throw new Error(
                `(HecsUtil) could not find configured HECS rate for income=${e}, hecsConfig=\n${JSON.stringify(t, null, 2)}\n`,
              );
            const r = e * n.rate,
              i = Math.round(100 * r) / 100,
              s = {
                income: e,
                repayment: i,
                rate: n.rate,
                __debug: {
                  rateItem: n,
                  calcSteps: [
                    `repayment = round2(income * rate) = round2(${e} * ${n.rate}) = ${i}`,
                  ],
                },
              };
            return s;
          }
          static calcHecsMarginal(e, t) {
            const n = t.ratesMarginal.find((t) => e < t.below);
            if (!n)
              throw new Error(
                `(HecsUtil.calcHecsMarginal) could not find configured HECS/HELP rate for income=${e}, hecsConfig=\n${JSON.stringify(t, null, 2)}\n`,
              );
            const r = e - n.from,
              s = r * n.rate,
              o = s + n.base,
              a = i.z.roundTo(o, 2),
              l = {
                income: e,
                repayment: a,
                rate: n.rate,
                __debug: {
                  rateItem: n,
                  calcSteps: [
                    `incomeForBand = income - from = ${e} - ${n.from} = ${r}`,
                    `repaymentFromRate = incomeForBand * rate = ${r} * ${n.rate} = ${s}`,
                    `repayment = round2(repaymentFromRate + base) = round2(${s} + ${n.base}) = ${a}`,
                  ],
                },
              };
            return l;
          }
        }
        var o = n(50781),
          a = n(84086),
          l = n(15526);
        class c {
          static summariseStudentLoans(e, t) {
            const n = e.map((e) => e.studentLoanResult),
              r = (0, l.A)(n, (e) => e.repaymentMonthly),
              i = (0, l.A)(n, (e) => e.loanLiability);
            ((t.totalHecsPmtMonthly = r),
              (t.totalHecsLiabilities = i),
              (t.hasAnyHecsData = r > 0),
              (t.hasAnyHecsLiabilities = i > 0));
          }
          static calcStudentLoanRepayment(e, t, n) {
            const {
                serviceabilityConfig: i,
                yearFrequency: l,
                monthFrequency: c,
              } = e,
              p = i.studentLoans,
              d = p.studentLoanType,
              u = (0, a.R3R)(p) && n.hasStudentLoan,
              m = u && p.showLiabilityInput,
              h = m ? n.loanLiability : 0,
              g = u ? t : 0;
            let y = new a.Zrx();
            if (
              ((y.hasStudentLoan = u),
              (y.hasLiability = m),
              (y.loanLiability = h),

/* ===== DTI/LVR cap | original pretty lines 23055-23265 ===== */
        n.d(t, { O: () => c });
        var r = n(98047),
          i = n(13164),
          s = n(35873),
          o = n(84086),
          a = n(19637);
        function l(e) {
          return Math.max(e, 0);
        }
        class c {
          static calculateDti(e, t) {
            const { dtiConfig: n } = e,
              r = n.items.map((e) => {
                const n = c._calculateDtiItem(t, e);
                return n;
              });
            return r;
          }
          static _calculateDtiItem(e, t) {
            const n = c._calculateDtiItem2(e, t, {
                deductProposedLoanPrincipal: !1,
              }),
              r = c._calculateDtiItem2(e, t, {
                deductProposedLoanPrincipal: !0,
              }),
              i = Math.min(
                r.remainBpBySurplusIncome,
                n.maxBpByDtiLvr,
                n.maxBpByProductLvr,
              ),
              s = n.isValid ? i : 0,
              o = {
                ...r,
                maxBpAmtByLVR: n.maxBpAmtByLVR,
                finalMaxBpAmt: n.finalMaxBpAmt,
                maxBpBySurplusIncome: n.maxBpBySurplusIncome,
                maxBpByDtiLvr: n.maxBpByDtiLvr,
                maxBpByProductLvr: n.maxBpByProductLvr,
                maxBpAmt: n.finalMaxBpAmt,
                maxLoanAmount: n.maxLoanAmount,
                _maxBpAmtLegacy: i,
                _maxLoanAmountLegacy: s,
              };
            return o;
          }
          static _calculateDtiItem2(e, t, n) {
            let r = 0;
            const s = n.deductProposedLoanPrincipal;
            s && (r = e.totalProposedBalanceDebt);
            const o = t.surplusIncomeServiceabilityAmt,
              c = e.interimNetSurplusIncome - o,
              p = -(0, i.PV)(e.interestEffRate, e.periods, c),
              d = e.totalIncome,
              u = 0 === d ? 0 : p / d;
            let m = u - t.maxDti;
            m = Math.max(m, 0);
            const h = m * d;
            let g = p - e.totalOngoingBalanceDebt - r;
            g = Math.max(g, 0);
            let y = g - h;
            y = a.z.roundTo(y, 7);
            let f = e.maxLvr * e.propertyValue;
            ((f = l(f - r)), (f = a.z.roundTo(f, 7)));
            let v = t.maxLvr * e.propertyValue;
            ((v = l(v - r)), (v = a.z.roundTo(v, 7)));
            const w = Math.min(y, f),
              b = Math.max(Math.min(w, v), 0),
              $ = b + r;
            let _ = 1;
            isFinite(e.propertyValue) &&
              e.propertyValue > 0 &&
              (_ = $ / e.propertyValue);
            const M = (b + e.totalOngoingBalanceDebt + r) / d,
              R =
                (M > t.minDti || (0 === M && 0 === t.minDti)) && M <= t.maxDti,
              C =
                (_ > t.minLvr || (0 === _ && 0 === t.minLvr)) && _ <= t.maxLvr,
              S = R && C,
              x = S ? b : 0,
              A = y,
              I = v,
              L = f,
              E = b,
              P = {
                config: t,
                dtiBaseInputs: e,
                surplusIncomeServiceabilityAmt: o,
                interimNmiAmt: c,
                interimBpAmt: p,
                bpAmtLessOngoing: g,
                interimDti: u,
                interimDtiDiff: m,
                adjustBorrow: h,
                maxBpAmt: w,
                maxBpAmtByLVR: v,
                finalMaxBpAmt: b,
                maxBpBySurplusIncome: y,
                maxBpByDtiLvr: v,
                maxBpByProductLvr: f,
                remainBpBySurplusIncome: A,
                remainBpByDtiLvr: I,
                remainBpByProductLvr: L,
                remainBpFinal: E,
                dti: M,
                lvr: _,
                isValidDti: R,
                isValidLvr: C,
                isValid: S,
                maxLoanAmount: x,
                hasResult: !1,
                _maxBpAmtLegacy: 0,
                _maxLoanAmountLegacy: 0,
              };
            return P;
          }
          static getRepaymentInfo(e, t, n) {
            const { serviceabilityConfig: r } = e,
              i = new s.QHH();
            let o;
            if (n.productGroup) {
              const e = i.getLimitsFromProductGroups([n.productGroup]);
              o = e.lvr;
            } else {
              const e = i.getLimitFromLimitsList(n.product.rates);
              o = e.lvr;
            }
            let a = Number.MAX_SAFE_INTEGER,
              l = !0;
            if (r.isServicingMode) {
              let e = 0;
              (t.runtimeProposedLoans.forEach((t) => {
                const n = t.rpyViewModel.appModel.repaymentModel.propertyValue;
                e += n;
              }),
                e > 0 && ((a = e), (l = !1)));
            }
            t.repaymentCalcActivated && l && (a = n.propertyValue);
            const c = { maxLvr: o.max, propertyValue: a };
            return c;
          }
          static getDtiScenario(e, t, n) {
            const { dtiConfig: r } = e,
              i = t.applicantSummary.annualIncome,
              s = t.applicantSummary.monthlyIncome,
              o = t.expenseResult;
            let a = 0;
            "gross" === r.incomeType
              ? (a = i.totalGrossIncomeDtiFactorAdjusted)
              : "net" === r.incomeType && (a = i.totalNetIncomeFactorAdjusted);
            const l = s.totalNetIncomeFactorAdjusted,
              c = o.livingExpenseSensitisedMonthly,
              p = l - c,
              d = e.serviceabilityConfig.studentLoans.includeStudentLoanInDti,
              u = d ? o.totalHecsLiabilities : 0,
              m = o.creditCardLimit + o.totalOngoingLiabilities + u,
              h = o.totalProposedLoanBalanceDebt,
              g = n.propertyValue,
              y = t.bpScenarioRates.borrowingPowerEffInterestRate,
              f = t.bpScenarioRates.borrowingPowerInterestRate,
              v = t.borrowingPowerPeriods,
              w = n.maxLvr,
              b = {
                totalIncome: a,
                netMonthlyIncome: l,
                livingExpenses: c,
                interimNetSurplusIncome: p,
                totalOngoingBalanceDebt: m,
                totalProposedBalanceDebt: h,
                propertyValue: g,
                interestEffRate: y,
                interestRate: f,
                periods: v,
                maxLvr: w,
              };
            return b;
          }
          static getDtiMessage(e, t) {
            const n = t.debtToIncomeRatio,
              r = t.totalProposedLoanLvr;
            let i = null;
            if (e.showDtiMessage) {
              const t = e.messages;
              for (let e = t.length - 1; e >= 0; e--) {
                let s = t[e];
                const o = n > s.minDti || 0 === s.minDti,
                  a = n <= s.maxDti,
                  l = r > s.minLvr || 0 === s.minLvr,
                  c = r <= s.maxLvr,
                  p = o && a && l && c;
                if (p) {
                  i = s;
                  break;
                }
              }
            }
            return (i || (i = new o.FV9()), i);
          }
          static selectMaxDti(e, t, n) {
            const { dtiConfig: i } = e;
            let s = new o.lIl();
            if (((s.dtiBaseInputs = n), i.useDtiLvrLookup)) {
              const e = t.filter((e) => e.isValid);
              if (e.length) {
                let t = (0, r.A)(e, (e) => e.maxLoanAmount);
                t && (s = t);
              }
              s.hasResult = !0;
            }
            return s;
          }
        }

/* ===== expenses and HEM floor | original pretty lines 23310-23493 ===== */
          static calculateExpenses(e, t, n, r, i) {
            const { livingExpenseData: a } = e,
              l = new o.fQ2(),
              c = n.households;
            return (
              c.forEach((n) => {
                const r = n.livingExpenseModel._regionExpense,
                  i = {
                    incomeRangeMaxCompare: a.incomeRangeMaxCompare,
                    enableHemLinearInterpolation:
                      a.enableHemLinearInterpolation,
                    regionExpense: r,
                  },
                  o = m(t, n);
                n.rentalPropertyLivingExpense = o;
                const c = g._calculateSensitisedLivingExpense(e, n, i, o);
                n.livingExpenseResult = c;
                const p = s.y._mergeAdjustedHemResult(
                  l.adjustedHemResult,
                  c.adjustedHemResult,
                );
                ((l.adjustedHemResult = p),
                  (l._livingExpenseHemBaseMonthly +=
                    p._livingExpenseHemBaseMonthly),
                  (l._livingExpenseCustomerBaseMonthly +=
                    c._livingExpenseCustomerBaseMonthly),
                  (l.livingExpenseCustomerMonthly +=
                    c.livingExpenseCustomerMonthly),
                  (l.livingExpenseCalculatedMonthly +=
                    c.livingExpenseCalculatedMonthly),
                  (l.livingExpenseDiscretionaryMonthly +=
                    c.livingExpenseDiscretionaryMonthly),
                  (l.livingExpenseDiscretionaryDisplayMonthly +=
                    c.livingExpenseDiscretionaryDisplayMonthly),
                  (l.livingExpenseSensitisedMonthly +=
                    c.livingExpenseSensitisedMonthly),
                  (l._livingExpenseSensitisedNonDiscretionaryMonthly +=
                    c._livingExpenseSensitisedNonDiscretionaryMonthly));
              }),
              p.Z.summariseStudentLoans(r.applicantList, l),
              g._calculateCreditCardExpense(e, n.expenseModel, l),
              g._calculateLoanExpense(n.expenseModel, l),
              g._calculateRentalExpense(e, l, t),
              g._calculateTotalExpense(e, t, l, i),
              (l.securedLoanResults = i.securedLoanResults),
              (l.totalSecuredLoanPmtMonthly = i.totalSecuredLoanPmtMonthly),
              (l.totalSecuredLoanPmtAnnual = i.totalSecuredLoanPmtAnnual),
              (l.totalOngoingLiabilities = i.totalOngoingLiabilities),
              l
            );
          }
          static _calculateRentalExpense(e, t, n) {
            const { monthFrequency: s, yearFrequency: o } = e,
              a = n.map((e) => {
                const t = (0, r.A)(
                  e.annualExpenseOwnershipList.map((e) => e.ownership),
                );
                return {
                  sensitised: e.annualExpenseTotalExpenseFloored * t,
                  user: e.annualExpenseTotalDeclared,
                  min: e.annualExpenseTotalMinimum,
                };
              }),
              l = (0, d.N)({ sensitised: 0, user: 0, min: 0 }, ...a),
              p = (0, i.A)(l, (e) => c.$Z.convertToFrequency(e, o, s));
            Object.assign(t, {
              totalRentalExpenseUserAnnual: l.user,
              totalRentalExpenseMinimumAnnual: l.min,
              totalRentalExpenseSensitisedAnnual: l.sensitised,
              totalRentalExpenseUserMonthly: p.user,
              totalRentalExpenseMinimumMonthly: p.min,
              totalRentalExpenseSensitisedMonthly: p.sensitised,
            });
          }
          static _calculateSensitisedLivingExpense(e, t, n, r) {
            const { serviceabilityConfig: i } = e,
              a = t.livingExpenseModel,
              c = new o.y5P(),
              { livingExpenseMeasureStrategy: p } = i;
            s.y.applyCustomerLivingExpenseOverrides(
              t,
              a.detailedExpense.items,
              a.detailedExpense.categoryOverridesDef,
            );
            let d = 0,
              u = c.nzDefaultLivingExpenseResult;
            switch (p) {
              case o.JSM.hem:
                d = l.e.calculateBaseLivingExpenseHem(t, n);
                break;
              case o.JSM.nzDefault:
                ((u = l.e.calculateBaseLivingExpenseNzDefault(e, t)),
                  (d = u.totalExpense));
                break;
              default:
                throw new Error(
                  `(ExpenseCalcUtil) _calculateSensitisedLivingExpense: Unsupported livingExpenseMeasureStrategy = "${p}"`,
                );
            }
            const m = s.y.precalculateCustomerLivingExpense(e, a);
            s.y.calcExpenseItemResultGroup(m);
            const h = g._calculateHouseholdAdjustedHem(e, d, t, m, r);
            m._isAdjustedHemActive = h._isAdjustedHemActive;
            const y = h.livingExpenseCalculatedMonthly,
              f = m.combinedValue,
              v = m.displayCombinedValue,
              w = m.nonDiscretionaryValue,
              b = m.discretionaryValue,
              $ = m.displayDiscretionaryValue,
              _ = a.detailedExpense;
            _.itemsTotal = f;
            const M = _.summaryFreq.id;
            ((_.summaryValue = v[M]),
              (_.hasUserEnteredExpenses = _.summaryValue > 0),
              (m.isBelowMinValue = i.minMonthlyLivingExpense > v.month),
              (m.isBelowHem = d > w.month),
              (m.warningDisplayValues = {
                hasUserEnteredExpenses: _.hasUserEnteredExpenses,
                minMonthlyLivingExpense: i.minMonthlyLivingExpense,
                hemValue: d,
                nonDiscretionaryValue: w.month,
              }));
            const R = w.month,
              C = h._customerLoanExpenseMonthly,
              S = R,
              x = Math.max(y, S),
              A = b.month + C,
              I = x + A,
              L = $.month;
            return (
              (c.expenseItemResults = m),
              (c.livingExpenseCustomer = f),
              (c._livingExpenseCustomerBaseMonthly = R),
              (c.livingExpenseCustomerMonthly = S),
              (c._livingExpenseHemBaseMonthly = d),
              (c._livingExpenseHemId = n.regionExpense.id),
              (c._livingExpenseCalcData = n),
              (c.livingExpenseCalculatedMonthly = y),
              (c._livingExpenseSensitisedNonDiscretionaryMonthly = x),
              (c.livingExpenseDiscretionaryMonthly = A),
              (c.livingExpenseDiscretionaryDisplayMonthly = L),
              (c.livingExpenseSensitisedMonthly = I),
              (c.adjustedHemResult = h),
              (c.nzDefaultLivingExpenseResult = u),
              (c.livingExpenseMeasureStrategy = p),
              c
            );
          }
          static _calculateHouseholdAdjustedHem(e, t, n, r, i) {
            const o = n._loanLiabilitiesAsExpenses,
              l = a.Q._calcLiabilities(e, o),
              c = s.y.getAdjustedHemResult(t, l, r, i);
            return c;
          }
          static _calculateCreditCardExpense(e, t, n) {
            const { serviceabilityConfig: r } = e;
            let i = 0;
            const s = t.creditCardLimit,
              o = s * r.creditCardLimitFactor;
            o > 0 && (i = r.creditCardMinimumRepayment);
            const a = Math.max(i, o);
            ((n.creditCardLimit = s),
              (n.creditCardRepaymentCustomer = o),
              (n.creditCardRepaymentDefault = i),
              (n.creditCardRepaymentSensitised = a));
          }
          static _calculateLoanExpense(e, t) {
            t.loanExpenseMonthly = e.loanExpenseMonthly;
          }
          static _calculateTotalExpense(e, t, n, r) {
            const { monthFrequency: i, yearFrequency: s } = e,
              o =
                n.livingExpenseSensitisedMonthly +
                n.creditCardRepaymentSensitised +
                n.loanExpenseMonthly +
                r.totalSecuredLoanPmtMonthly +
                n.totalRentalExpenseSensitisedMonthly;
            return (
              (n.expenseTotalMonthly = o),
              (n.expenseTotalAnnual = c.$Z.convertToFrequency(o, i, s)),
              n
            );
          }
        }

/* ===== existing liability repayments | original pretty lines 23521-23700 ===== */
          static _calcLoans(e, t) {
            const { monthFrequency: n, yearFrequency: r } = e,
              i = t._loanLiabilities;
            let s = f._calcLiabilities(e, i);
            const o = (0, d.A)(s, (e) => (e.toBePaidOut ? 0 : e.monthlyPmt)),
              l = a.$Z.convertToFrequency(o, n, r),
              c = (0, d.A)(i, (e) =>
                e.toBePaidOut ? 0 : e.remainingLimit + e.currentRedraw,
              ),
              p = {
                totalOngoingLiabilities: c,
                securedLoanResults: s,
                totalSecuredLoanPmtMonthly: o,
                totalSecuredLoanPmtAnnual: l,
              };
            return p;
          }
          static _calcLiabilityGroups(e, t) {
            let n = t.map((t) => {
                const n = f._calcLiabilities(e, t.liabilities);
                return n;
              }),
              r = (0, u.A)(n);
            return r;
          }
          static _calcLiabilities(e, t) {
            const {
              serviceabilityConfig: n,
              monthFrequency: r,
              yearFrequency: i,
            } = e;
            f._fixLoansIoPeriod(t, n.securedLoanIoBufferMonths);
            const s = f._calcLoansPMT(e, t);
            return s;
          }
          static _fixLoansIoPeriod(e, t) {
            const n = e.map((e) => {
              if (e.hasIo) {
                const n = e.constraints.securedLoanIoTermMonths;
                ((n.max = Math.max(e.remainingTermMonths - t, t)),
                  (n.max = Math.min(n.max, e.remainingTermMonths)),
                  (e.constraints.securedLoanIoTermMonths = n),
                  (e.ioTermMonths = o.RI4.clampValue(e.ioTermMonths, n)));
              }
              return e;
            });
            return n;
          }
          static _calcLoansPMT(e, t) {
            const {
                monthFrequency: n,
                yearFrequency: r,
                negativeGearingService: i,
              } = e,
              o = t.map((e) => {
                const t = e.loanType,
                  o = new c.XO();
                if (((o.loanType = t), !(0, m.A)(t.sensitisedRate)))
                  throw new Error(
                    "(ExpenseLoanCalcUtil._calcLoansPMT) failed to get valid loanType sensitise rate",
                  );
                let l = 0;
                t.collectCurrentRate && (l = e.currentRate + t.userRateBuffer);
                let u = Math.max(l, t.sensitisedRate),
                  f = u / n.periodsPerYear,
                  v = a.$Z.convertToFrequency(
                    e.currentPmt,
                    e.currentPmtFreq,
                    n,
                  ),
                  w = t.repaymentFactor;
                v *= w;
                let b = 0,
                  $ = t.minMonthlyPmt,
                  _ = e.remainingLimit + e.currentRedraw,
                  M = Math.max(0, _);
                const R = M * t.outstandingBalanceFactor,
                  C = M * t.araFactor;
                let S = t.collectPrincipal && e.remainingTermMonths + M > 0;
                if (S) {
                  let n = e.remainingTermMonths;
                  (t.collectIo && e.hasIo && (n -= e.ioTermMonths),
                    t.sensitisePeriods > 0 &&
                      (n = Math.min(n, t.sensitisePeriods)),
                    (n -= t.termDeduction),
                    t.calculateInterestOnly
                      ? (b = M * f)
                      : ((b = -(0, s.I4)(f, n, M)), n <= 0 && (b = M)));
                  const r = y.DS.w.resolveRate(t.negativeGearRate, e),
                    a =
                      e.taxDeductibleInterestEnabled &&
                      t.hemInvestmentInterestDeduction,
                    l = e.taxDeductibleInterestEnabled,
                    c = l ? e.remainingLimit * r : 0,
                    d = a ? e.remainingLimit * e.currentRate : 0,
                    u = new g.vM(),
                    m = i.getEffectiveLiabilityOwnerships(e);
                  ((u.tax = p.W.apportionAmount(c, m)),
                    (u.hem = p.W.apportionAmount(d, m)),
                    (o.annualTaxDeductibleInterest = u));
                }
                const x = R / 12 + v,
                  A = C + v;
                ((o.toBePaidOut = t.allowToBePaidOut && e.toBePaidOut),
                  (o.calcMonthlyPmt = b),
                  (o.currentMonthlyPmt = v),
                  (o.minMonthlyPmt = $),
                  (o.outstandingBalanceFactored = R),
                  (o.balancePlusRepayment = x),
                  (o.araRepayment = A));
                let I = Math.max($, b, v, R, x, A);
                e.loanType.balancePlusRepayment && (I = x);
                const L = (0, d.A)(
                    e.applicantOwnershipList,
                    (e) => e.ownership,
                  ),
                  E = I * L,
                  P = h.z.roundTo(E, 2);
                ((o.monthlyPmtTotal = I),
                  (o.totalOwnershipPct = L),
                  (o.monthlyPmt = P));
                let T = P;
                if (t.collectCurrentPmt) {
                  const e = v * L;
                  T = h.z.roundTo(e, 2);
                }
                return (
                  (o.displayMonthlyPmt = T),
                  (o.annualPmt = a.$Z.convertToFrequency(o.monthlyPmt, n, r)),
                  (o.annualPmt = h.z.roundTo(o.annualPmt, 2)),
                  (e.loanResult = o),
                  o
                );
              });
            return o;
          }
          static liabilityGroupModelToView(e) {
            const t = e.borrowingRequestModel.loanLiabilityGroups;
            t.forEach(f.updateLiabilityGroupViewOptions);
          }
          static updateLiabilityGroupViewOptions(e) {
            const t = e.configGroup,
              { createStrategy: n } = t,
              r = f._getAvailableLoanTypesForGroup(e),
              i = e.enabled && g("addIndividual"),
              s =
                e.enabled &&
                g("addIndividualPills", "addUnusedPills") &&
                r.length > 0,
              o = "radioYesNo" === t.toggleStyle,
              a = "checkbox" === t.toggleStyle,
              c = "radioYesNo" === t.interestOnlyToggleStyle,
              p = "checkbox" === t.interestOnlyToggleStyle,
              d = "labelOnly" === t.liabilityTypeInputAs,
              u = !t.disableRemove,
              m = "labelOnly" !== t.liabilityTypeInputAs && r.length > 1,
              h = l.IW[t.liabilityTypeInputAs];
            function g(...e) {
              return e.includes(n);
            }
            e.viewOptions = {
              availableLoanTypes: r,
              show_addButton: i,
              show_addPills: s,
              labels: t.labels,
              show_toggleRadio: o,
              show_toggleCheck: a,
              show_interestOnlyRadio: c,
              show_interestOnlyCheck: p,
              show_typeLabel: d,
              show_remove: u,
              show_typeChoose: m,
              liabilityTypeInputAs: h,
              remainingTermInputMode: t.remainingTermInputMode,
            };
          }
          static _getAvailableLoanTypesForGroup(e) {
            const { createStrategy: t, items: n } = e.configGroup;
            if ("addUnusedPills" !== t) return n;
            const i = e.liabilities.map((e) => e.loanType),

/* ===== income, tax, factors | original pretty lines 23950-24430 ===== */
          static calculateTotalIncome(e, t, n, r) {
            d.N._calcSelfEmployment(e, n.selfEmploymentList);
            const i = y(e, n, t, r);
            return i;
          }
          static calcApplicantsIncomeGross(e, t, n, r, i) {
            const { payslipService: s } = e,
              o = t.members,
              a = o.map((s) => {
                const o = new u.RcZ();
                ((o.applicant = s),
                  (o.index = s.index),
                  (o.applicantNum = s.applicantNum),
                  (o.dependants = t.dependants),
                  (o.postcode = t.postcode),
                  (o.relationshipType = s.relationshipType));
                const a = o.annualIncome;
                ((a.investmentIncomeInterestTax =
                  s.investmentIncomeInterestTax),
                  (a.investmentIncomeInterestHem =
                    s.investmentIncomeInterestHem));
                const l = M._calcGrossPayg(e, o.applicant._primaryIncome);
                return (
                  Object.assign(a, l),
                  M._calcAnnualOtherIncome(e, o),
                  M._calcAnnualTaxDeductibleInterestIncomes(e, o),
                  _(o, i),
                  M._calcAnnualRentalIncome(e, n, o),
                  d.N._calcAnnualSelfEmployment(r, o),
                  M._calcTotalAnnualFactoredIncomeGross(e, o),
                  o
                );
              });
            return a;
          }
          static calcApplicantsIncomeNet(e, t) {
            const { monthFrequency: n, yearFrequency: r } = e;
            return (
              t.forEach((t) => {
                (M._calcTaxAnnualFactoredIncomeNet(e, t),
                  (t.monthlyIncome = M.incomeSummaryToFreq(
                    new u.mBg(),
                    t.annualIncome,
                    r,
                    n,
                  )));
              }),
              t
            );
          }
          static _calcGrossPayg(e, t) {
            const { paygConfig: n, yearFrequency: r } = e;
            if (!t)
              return {
                grossPaygIncome: 0,
                netPaygIncome: 0,
                hecsFactorAdjustedGrossPaygIncome: 0,
              };
            let i = 0,
              s = 0;
            const o = l.$Z.convertToFrequency(t.income, t.incomeFrequency, r);
            if (c.isGrossIncome(t.incomeType)) i = o;
            else {
              s = o;
              const e = o / 52,
                t = a.b.weeklyNetToWeeklyGrossSolver(e, n.rates, n);
              i = t.solverInfo.weeklyGrossIncome;
            }
            const p = i * t.incomeCategory.hecsFactor,
              d = {
                grossPaygIncome: i,
                netPaygIncome: s,
                hecsFactorAdjustedGrossPaygIncome: p,
              };
            return d;
          }
          static _calcTotalAnnualFactoredIncomeGross(e, t) {
            const n = e.negativeGearingConfig.forbidNegativeTaxDeduction,
              r = t.applicant,
              i = t.annualIncome,
              o = i.investmentIncomeInterestTax + i.otherDeductibleIncomeTax,
              a = n ? Math.max(0, o) : o,
              l = i.investmentIncomeInterestHem + i.otherDeductibleIncomeHem,
              c =
                i.grossPaygIncome +
                i.grossOtherIncome +
                i.grossRentalIncome +
                i.grossSelfEmploymentIncome,
              p =
                i.grossPaygIncome +
                i.factorAdjustedOtherIncome +
                i.factorAdjustedRentalIncome +
                i.factorAdjustedSelfEmploymentIncome;
            let d = (0, s.A)([
              i.grossPaygIncome,
              i.hemFactorAdjustedOtherIncome,
              i.hemFactorAdjustedRentalIncome,
              i.hemFactorAdjustedSelfEmploymentIncome,
            ]);
            d -= l;
            const u =
                i.hecsFactorAdjustedGrossPaygIncome +
                i.hecsFactorAdjustedOtherIncome +
                i.hecsFactorAdjustedRentalIncome +
                i.hecsFactorAdjustedSelfEmploymentIncome,
              h =
                i.grossPaygIncome +
                i.dtiFactorAdjustedOtherIncome +
                i.dtiFactorAdjustedRentalIncome +
                i.dtiFactorAdjustedSelfEmploymentIncome,
              g =
                i.grossPaygIncome +
                i.grossOtherIncomeTaxable +
                i.grossRentalIncomeTaxable +
                i.grossSelfEmploymentIncomeTaxable,
              y =
                i.grossPaygIncome +
                i.netOtherIncomeTaxable +
                i.netRentalIncomeTaxable +
                i.netSelfEmploymentIncomeTaxable,
              f = m.Z.calcStudentLoanRepayment(e, u, r.studentLoan),
              v = g - a,
              w = y - a;
            return (
              (i.totalTaxableIncomeDeductionsTax = a),
              (i.totalTaxableIncomeDeductionsHem = l),
              (i.totalGrossIncome = c),
              (i.totalGrossIncomeFactorAdjusted = p),
              (i.totalGrossIncomeHemFactorAdjusted = d),
              (i.totalGrossIncomeHecsFactorAdjusted = u),
              (i.totalGrossIncomeDtiFactorAdjusted = h),
              (i.totalTaxableGrossIncome = g),
              (i.totalTaxableGrossIncomeFactored = y),
              (i.totalTaxableGrossIncomeGeared = v),
              (i.totalTaxableGrossIncomeFactoredGeared = w),
              (t.studentLoanResult = f),
              (i.studentLoanExpense = f.repaymentAnnual),
              t
            );
          }
          static _calcTaxAnnualFactoredIncomeNet(e, t) {
            const {
                applicant: n,
                annualIncome: r,
                studentLoanResult: i,
                annualIncome: {
                  totalTaxableGrossIncome: o,
                  totalTaxableGrossIncomeFactored: a,
                  totalTaxableGrossIncomeGeared: l,
                  totalTaxableGrossIncomeFactoredGeared: c,
                  totalGrossIncome: d,
                  totalGrossIncomeFactorAdjusted: m,
                },
              } = t,
              { serviceabilityConfig: h } = e,
              g = R(e, l);
            let y = R(e, c);
            const f = o - g;
            let v = a - y,
              w = { type: u.pWv.default };
            switch (h.netIncomeStrategy) {
              case u.pWv.deductUnfactoredTax: {
                const e = y,
                  t = v;
                ((y = g), (v = c - y));
                const n = t - v,
                  r = {
                    type: u.pWv.deductUnfactoredTax,
                    taxExpense: g,
                    originalTaxExpenseFactored: e,
                    taxIncreasedBy: n,
                    taxExpenseFactored: y,
                    originalInterimNetIncomeAfterTaxFactoredGeared: t,
                    interimNetIncomeAfterTaxFactoredGeared: v,
                  };
                w = r;
                break;
              }
              case u.pWv.prorataFactored:
              case u.pWv.prorataTaxableFactored:
              case u.pWv.default:
                break;
              default:
                h.netIncomeStrategy;
            }
            const b = f,
              $ = v,
              _ = M._calcSimpleMedicareExpense(e, g, l),
              C = M._calcSimpleMedicareExpense(e, y, c),
              { kiwiSaverContribAmt: S } = M._calcKiwiSaverContribAmt(
                e,
                n.kiwiSaverContribPct,
                r,
              ),
              x = b - _ - S - i.repaymentAnnual,
              A = (Math.max(x, 0), $ - C - S - i.repaymentAnnual),
              I =
                (Math.max(A, 0),
                (0, s.A)([
                  r.grossOtherIncomeUntaxed,
                  r.grossRentalIncomeUntaxed,
                  r.grossSelfEmploymentIncomeUntaxed,
                ])),
              L = (0, s.A)([
                r.netOtherIncomeUntaxed,
                r.netRentalIncomeUntaxed,
                r.netSelfEmploymentIncomeUntaxed,
              ]),
              E = x + I;
            let P = A + L;
            switch (h.netIncomeStrategy) {
              case u.pWv.deductUnfactoredTax:
                break;
              case u.pWv.prorataTaxableFactored: {
                const e = 0 === o ? 0 : a / o,
                  t = x * e;
                ((P = t + L),
                  (P = p.z.roundTo(P, 4)),
                  (w = {
                    type: u.pWv.prorataTaxableFactored,
                    totalTaxableGrossIncome: o,
                    totalTaxableGrossIncomeFactored: a,
                    totalUntaxedGrossIncome: I,
                    originalTotalNetIncomeFactorAdjusted: P,
                    taxableIncomeRatio: e,
                    proRataNetTaxableIncome: t,
                    totalNetIncomeMinusUntaxedGrossIncome: x,
                    totalNetIncome: E,
                    totalNetIncomeFactorAdjusted: P,
                  }));
                break;
              }
              case u.pWv.prorataFactored: {
                const e = P;
                let t = 0;
                d > 0 &&
                  ((t = p.z.roundTo(m / d, 8)),
                  (P = E * t),
                  (P = p.z.roundTo(P, 4)));
                const n = {
                  type: u.pWv.prorataFactored,
                  grossIncomeRatio: t,
                  originalTotalNetIncomeFactorAdjusted: e,
                  totalGrossIncome: d,
                  totalNetIncome: E,
                  totalGrossIncomeFactored: m,
                  totalNetIncomeFactorAdjusted: P,
                };
                w = n;
                break;
              }
              case u.pWv.default:
                break;
              default:
                h.netIncomeStrategy;
            }
            return (
              (r.interimNetIncomeAfterTaxGeared = f),
              (r.interimNetIncomeAfterTaxFactoredGeared = v),
              (r.interimNetIncomeAfterTax = b),
              (r.interimNetIncomeAfterTaxFactored = $),
              (r.totalNetIncome = E),
              (r.totalNetIncomeFactorAdjusted = P),
              (r.taxExpense = g),
              (r.taxExpenseFactored = y),
              (r.simpleMedicareExpense = _),
              (r.simpleMedicareExpenseFactorAdjusted = C),
              (r.kiwiSaverContribAmt = S),
              (r._incomeStrategyInfo = w),
              t
            );
          }
          static _calcSimpleMedicareExpense(e, t, n) {
            const { serviceabilityConfig: r } = e,
              i = r.simpleMedicareLevy,
              s = 0 == t ? 0 : i;
            let o = n * s;
            return ((o = p.z.roundTo(o, 2)), o);
          }
          static _calcKiwiSaverContribAmt(e, t, n) {
            const { serviceabilityConfig: r } = e,
              i = r.kiwiSaverContributions;
            let s = 0;
            return (
              i.enabled &&
                ((s = n.grossPaygIncome * t.value), (s = p.z.roundTo(s, 2))),
              { kiwiSaverContribAmt: s }
            );
          }
          static calcTaxOnAnnualGross(e, t) {
            const { yearFrequency: n, weekFrequency: r, paygConfig: i } = e,
              s = { ...r, periodsPerYear: 52 },
              o = l.$Z.convertToFrequency(t, n, s),
              c = a.b.weeklyGrossToAnnualNet(
                o,
                i.rates,
                i.lmitoRates,
                i.litoRates,
                i.medicareLevyBands,
                i,
              );
            return c;
          }
          static _calcAnnualOtherIncome(e, t) {
            const { payslipService: n } = e,
              r = t.applicant,
              i = r.payslips;
            ((t.payslipEstimateResults = i.map(n.calculatePayslipEstimate)),
              (t.payslipEstimateIncomeList = t.payslipEstimateResults
                .map(n.payslipEstimateToFactoredIncome)
                .flat()));
            const s = [
                ...r._calcOtherIncomeList,
                ...t.payslipEstimateIncomeList,
              ],
              o = s.map(e.normalizeIncomeFrequency),
              a = M._calculateBaseIncomeAdjustmentFactors(
                "individual",
                t.annualIncome.grossPaygIncome,
                o,
              ),
              l = a.map(M.factorIncome),
              c = p.z.sumNumberProps(new u.ozv(), ...l);
            t.otherAnnualIncomeResults = l;
            const d = t.annualIncome;
            return (
              (d.grossOtherIncome = c.amountUnfactored),
              (d.factorAdjustedOtherIncome = c.amountFactored),
              (d.hemFactorAdjustedOtherIncome = c.amountHemFactored),
              (d.hecsFactorAdjustedOtherIncome = c.amountHecsFactored),
              (d.dtiFactorAdjustedOtherIncome = c.amountDtiFactored),
              (d.grossOtherIncomeTaxable = c.amountTaxedUnfactored),
              (d.grossOtherIncomeUntaxed = c.amountUntaxedUnfactored),
              (d.netOtherIncomeTaxable = c.amountTaxedFactored),
              (d.netOtherIncomeUntaxed = c.amountUntaxedFactored),
              t
            );
          }
          static _calcAnnualTaxDeductibleInterestIncomes(e, t) {
            const n = t.applicant,
              r = n._calcTaxDeductibleInterestIncomeList.map(
                e.normalizeIncomeFrequency,
              ),
              i = r.map(M.factorIncome),
              s = p.z.sumNumberProps(new u.ozv(), ...i);
            t.taxDeductibleInterestIncomeResults = i;
            const o = t.annualIncome;
            ((o.hemFactorAdjustedOtherIncome += s.amountHemFactored),
              (o.hecsFactorAdjustedOtherIncome += s.amountHecsFactored),
              (o.investmentIncomeInterestTax += s.amountFactored));
          }
          static _calculateBaseIncomeAdjustmentFactors(e, t, n) {
            const s = (0, i.A)(n, (e) => e.incomeCategory.id),
              a = (0, r.A)(s, (e) =>
                (0, o.A)(e, (e) => e.incomeCategory.factor * e.income),
              ),
              l = n.map((n) => {
                const r = n.adjustmentFactors ?? [],
                  i = n.incomeCategory,
                  s = i.baseIncomeCapPct,
                  o = i.baseIncomeCapType ?? "individual",
                  l = a[i.id];
                if ("number" !== typeof s || 0 === l) return n;
                if (e !== o) return n;
                const c = t * s,
                  d = p.z.floorTo(c, 2);
                if (l <= d) return n;
                const u = {
                    _reason: `baseIncomeCapPct: "${i.label}" factored ${e} total ${l} exceeds ${d} (${s} of payg ${t})`,
                    factor: d / l,
                    dtiFactor: 1,
                    hecsFactor: 1,
                    hemFactor: 1,
                    taxed: 1,
                  },
                  m = [...r, u],
                  h = { ...n, adjustmentFactors: m };
                return h;
              });
            return l;
          }
          static _calcAnnualRentalIncome(e, t, n) {
            const r = n.applicant,
              i = t
                .map((e) => e.factored)
                .map((0, h.C)(r.index))
                .flatMap((e) => Object.values(e).filter(Boolean)),
              s = p.z.sumNumberProps(new u.ozv(), ...i);
            n.rentalAnnualIncomeResults = i;
            const o = n.annualIncome;
            return (
              (o.grossRentalIncome = s.amountUnfactored),
              (o.factorAdjustedRentalIncome = s.amountFactored),
              (o.hemFactorAdjustedRentalIncome = s.amountHemFactored),
              (o.hecsFactorAdjustedRentalIncome = s.amountHecsFactored),
              (o.dtiFactorAdjustedRentalIncome = s.amountDtiFactored),
              (o.grossRentalIncomeTaxable = s.amountTaxedUnfactored),
              (o.grossRentalIncomeUntaxed = s.amountUntaxedUnfactored),
              (o.netRentalIncomeTaxable = s.amountTaxedFactored),
              (o.netRentalIncomeUntaxed = s.amountUntaxedFactored),
              n
            );
          }
          static incomeSummaryToFreq(e, t, n, r) {
            for (let i in t) {
              const s = t[i];
              e[i] =
                "number" === typeof s
                  ? l.$Z.convertToFrequency(s, n, r)
                  : s && "object" === typeof s
                    ? M.incomeSummaryToFreq(e[i], s, n, r)
                    : s;
            }
            return e;
          }
          static sumIncomeSummary(e, t) {
            for (let n in e) "number" === typeof e[n] && (e[n] += t[n]);
            return e;
          }
          static factorIncome(e) {
            const t = e.incomeCategory,
              n = e.income,
              r = e.incomeCategory.maxAnnualIncome,
              i = M._applyIncomeFactorAdjustments(t, e.adjustmentFactors),
              s = M.applyFactors(i, r, n),
              o = p.z.roundNumberProps(4, s),
              a = Object.assign(new u.ozv(), o, {
                incomeCategory: t,
                _adjustmentFactors: e.adjustmentFactors,
              });
            return (i !== t && (a._adjustedIncomeCategory = t), a);
          }
          static _applyIncomeFactorAdjustments(e, t) {
            if (!t || t.length < 1) return e;
            const n = { ...e };
            return (
              t.forEach((e) => {
                Object.entries(e).forEach(([e, t]) => {
                  "number" === typeof t && 1 !== t && (n[e] = n[e] * t);
                });
              }),
              n
            );
          }
          static summariseApplicants(e) {
            const t = e.reduce(
              (e, t) => (
                M.sumIncomeSummary(e.annualIncome, t.annualIncome),
                M.sumIncomeSummary(e.monthlyIncome, t.monthlyIncome),
                Array.prototype.push.apply(
                  e.otherAnnualIncomeResults,
                  t.otherAnnualIncomeResults,
                ),
                e
              ),
              new u.RcZ(),
            );
            return t;
          }
          static applyFactors(e, t, n) {
            const r = n,
              i = Math.min(r, t),
              s = i * e.factor,
              [o, a] = p.z.splitAmount(e.taxed, s),
              [l, c] = p.z.splitAmount(e.taxed, i),
              d = {
                originalAmount: n,
                cap: t,
                amountUnfactored: i,
                amountFactored: s,
                amountHemFactored: i * e.hemFactor,
                amountHecsFactored: r * e.hecsFactor,
                amountDtiFactored: r * e.dtiFactor,
                amountTaxedUnfactored: l,
                amountUntaxedUnfactored: c,
                amountTaxedFactored: o,
                amountUntaxedFactored: a,
              };
            return d;
          }
          static normalizeIncomeFrequency(e, t) {

/* ===== assessment rate and term | original pretty lines 24700-24974 ===== */
            s.purpose === d.svB.EMPTY &&
              ((s.floorRate = r.floorRate),
              (s.buffer = r.customerInterestRateBuffer),
              (o = r.productInterestRateBuffer)),
            {
              interestRateConfig: r,
              floorRateConfig: s,
              productInterestRateBuffer: o,
            }
          );
        }
        class I {
          static getSensitiseRateItem(e, t, n, r) {
            const i = 0 === e ? `${r}-productFirstRate` : `${r}-revertRate`,
              s = t.activeRates[e].rateCalculated,
              o = s + n,
              l = t.product,
              c = {
                name: i,
                rateBase: s,
                rateSensitised: o,
                context: new a.W(l),
              };
            return c;
          }
          static calculateBorrowingPowerInterestRate(e, t, n, r) {
            const { serviceabilityConfig: i, monthFrequency: s } = e,
              { sensitisedRateResult: a, productInterestRateBuffer: l } = C(
                e,
                t,
                n,
                r,
              ),
              {
                sensitisedRateItem: c,
                sensitisedRate: p,
                ratesUnderConsiderationByType: d,
                floorRate: u,
              } = a;
            let m = null;
            c.context?.hasProduct && (m = c.context.product);
            const h = o.hH.getEffRate(p, s.periodsPerYear),
              g = d["defaultProduct"],
              y = d["user"],
              f = d["intro"],
              v = i.interestRate,
              w = i.interestRate.securedLoanRate,
              b = {
                productInterestRateBase: g?.rateBase ?? 0,
                productInterestRateBuffer: l,
                productInterestRate: g?.rateSensitised ?? 0,
                customerInterestRateBase: y?.rateBase ?? 0,
                customerInterestRateBuffer: u.buffer,
                customerInterestRate: y?.rateSensitised ?? 0,
                introRevertRateInterestRateBase: f?.rateBase ?? 0,
                introRevertRateInterestRateBuffer: u.buffer,
                introRevertRateInterestRate: f?.rateSensitised ?? 0,
                floorRate: u.floorRate,
                floorRateLookup: u,
                borrowingPowerInterestRate: p,
                borrowingPowerEffInterestRate: h,
                securedLoanRate: w,
                interestRateConfig: v,
                sensitisedRateResult: a,
                sensitisedRateProduct: m,
              };
            return b;
          }
          static _getProposedLoanRateForServicing(e, t) {
            let n = null;
            switch (t.useConsiderProposedLoanRate) {
              case l.AK.never:
                break;
              case l.AK.max:
                n = I._getProposedLoanRateMax(e);
                break;
              case l.AK.blend:
                n = I._getProposedLoanRateBlended(e);
                break;
              default:
                t.useConsiderProposedLoanRate;
            }
            return n;
          }
          static _getProposedLoanRateMax(e) {
            let t = null;
            const n = (0, r.A)(e, (e) => e.sensitisedRateResult.sensitisedRate);
            if (n) {
              const e = n.sensitisedRateResult.sensitisedRateItem,
                r =
                  n.rpyViewModelSensitised.appResultModel.repaymentResultModel
                    .product,
                i = Object.assign(new a.W(r), { sensitisedRateName: e.name });
              t = { ...e, name: "useProposedLoan-max", context: i };
            }
            return t;
          }
          static _getProposedLoanRateBlended(e) {
            let t = null;
            const n = (0, i.A)(e, (e) => {
              const t =
                e.rpyViewModelSensitised.appModel.repaymentModel.principal;
              return t;
            });
            if (n <= 0) return t;
            const r = e.map((e) => {
              const t =
                  e.rpyViewModelSensitised.appModel.repaymentModel.principal,
                r = t / n,
                i = e.sensitisedRateResult.sensitisedRate;
              let s = i * r;
              s = p.z.roundTo(s, 8);
              const o = {
                sensitisedRate: i,
                principalRatio: r,
                weightedRate: s,
              };
              return o;
            });
            let s = (0, i.A)(r, (e) => e.weightedRate);
            return (
              (s = p.z.roundTo(s, 8)),
              (t = {
                name: "useProposedLoan-blend",
                rateBase: s,
                rateSensitised: s,
                context: {
                  principalTotal: n,
                  weightedRates: r,
                  blendedRate: s,
                },
              }),
              t
            );
          }
          static _getDefaultRateItem(e, t, n) {
            const r = e,
              i = s.uM.filterToEntryRates(t.rates),
              l = s.E1.filterProductRatesLoose(i, t, e),
              c = l.rates,
              p = o._h.getInitialInterestRateFromProductRates(c, r),
              d = p + n,
              u = {
                name: "servicingReferenceRate",
                rateBase: p,
                rateSensitised: d,
                context: new a.W(t),
              };
            return u;
          }
          static _getProductRate(e, t, n) {
            let r = s.ux.getRatesByParameters({ term: t + 1 }, n.activeRates),
              i = r[0],
              o = s.ux.getRate(i, { principal: e });
            return o;
          }
          static _getPmtRate(e, t, n) {
            const r = c.G._getPeriods(t);
            let i = t.interestRate;
            const s = t.periods - r;
            return (s > 0 && (i = I._getProductRate(e, s, n)), i);
          }
          static _isIntro(e) {
            let t = !1;
            return (
              e.length > 1 &&
                (t = e.every(
                  (e) =>
                    s.wV.isVariableRate(e) &&
                    s.cY.isRepaymentPI(e.repaymentType),
                )),
              t
            );
          }
        }
        I._getSensitisedRateList = h;
      },
      49671(e, t, n) {
        "use strict";
        n.d(t, { G: () => c });
        var r = n(15526),
          i = n(50791),
          s = n(64326),
          o = n(13164),
          a = n(35873),
          l = n(41811);
        class c {
          static _principalFromPmt(e, t, n) {
            const r = n.bpScenarioRates.borrowingPowerEffInterestRate;
            let i = -(0, o.PV)(r, t, e, 0);
            return (isFinite(i) || (i = 0), i);
          }
          static _pmtFromPrincpal(e, t, n, r) {
            const i = this._getPeriods(n),
              s = l.hH.getEffRate(t, r.periodsPerYear);
            let a = -(0, o.I4)(s, i, e, 0);
            return (isFinite(a) || (a = 0), a);
          }
          static _getServiceabilityPeriods(e, t, n) {
            const { serviceabilityConfig: r } = e,
              i = c._getPeriods(t) - r.servicingTermDeduction,
              s = c._getProposedLoanServicingPeriods(e, n),
              o = s > 0 ? s : i;
            return o;
          }
          static _getProposedLoanServicingPeriods(e, t) {
            const { serviceabilityConfig: n } = e;
            let o = 0;
            switch (n.servicingConsiderProposedLoanTerm) {
              case s.rz.never:
                break;
              case s.rz.max: {
                const e = t.map((e) => {
                    const t =
                        e.rpyViewModelSensitised.appResultModel
                          .repaymentResultModel,
                      n = t.periods;
                    return n;
                  }),
                  r = Math.max(...e),
                  i = r - n.servicingTermDeduction;
                o = i;
                break;
              }
              case s.rz.weighted_average: {
                const e = (0, r.A)(t, (e) => {
                    const t =
                      e.rpyViewModelSensitised.appModel.repaymentModel
                        .principal;
                    return t;
                  }),
                  n = t.map((t) => {
                    const n =
                        t.rpyViewModelSensitised.appModel.repaymentModel
                          .principal,
                      r = n / e,
                      i =
                        t.rpyViewModelSensitised.appResultModel
                          .repaymentResultModel,
                      s = i.periods,
                      o = s * r;
                    return o;
                  });
                let s = (0, i.A)(n);
                return ((s = Math.trunc(s)), s);
              }
              default:
                n.servicingConsiderProposedLoanTerm;
            }
            return o;
          }
          static _getPeriods(e) {
            let t = c._getActiveIoPeriods(e);
            const n = e.periods - t;
            return n;
          }
          static _getProposedLoanPeriods(e, t) {
            let n = c._getActiveIoPeriods(e);
            if (e.isConstructionLoan) {
              const e = t.proposedLoans.constructionLoanIoMonths;
              n = Math.max(e, n);
            }
            const r = e.periods - n;
            return r;
          }
          static _getActiveIoPeriods(e) {
            let t = 0;
            const n = e._interestOnlyMode == a.M0q.LIMIT_TERM;
            return (n && e.repaymentType.interestOnly && (t = e.periodIo), t);
          }
          static _isIoLimitTerm(e) {
            const t = e._interestOnlyMode == a.M0q.LIMIT_TERM;
            return t;
          }
        }

/* ===== savings capacity buffer | original pretty lines 25143-25215 ===== */
        class a {
          static calcSavingsCapacityBuffer(e, t, n, r, i) {
            const { serviceabilityConfig: s } = e;
            let l = new o(),
              c = Math.max(1, s.savingsCapacityBufferFactor);
            return (
              c > 1 &&
                ((l = a._calcServiceabilityCapacityBuffer(e, t, n, r, i)),
                a._calculateTotalExpense(e, l, n.expenseResult)),
              l
            );
          }
          static _calcServiceabilityCapacityBuffer(e, t, n, s, o) {
            const { serviceabilityConfig: a, monthFrequency: l } = e,
              c = n.expenseResult,
              p =
                c.creditCardRepaymentSensitised +
                c.loanExpenseMonthly +
                c.totalSecuredLoanPmtMonthly +
                c.totalHecsPmtMonthly,
              d =
                c.livingExpenseCalculatedMonthly +
                c.livingExpenseDiscretionaryMonthly +
                p,
              u = n.applicantSummary.monthlyIncome.totalNetIncomeFactorAdjusted,
              m = u - d;
            let h = i.G._principalFromPmt(m, s, n);
            const g = a.interestRate.savingsCapacityBufferRate,
              y = o.calculationModel.productDescriptor,
              f = r.b._getPmtRate(h, t, y);
            let v = f;
            "number" === typeof g && g > 0 && (v = g);
            const w = i.G._pmtFromPrincpal(h, v, t, l);
            let b = Math.max(1, a.savingsCapacityBufferFactor),
              $ = w / b,
              _ = 1 / ((m + $) / m),
              M = m * _,
              R = m - M;
            const C = R + c.livingExpenseCalculatedMonthly,
              S = c.livingExpenseCustomerMonthly,
              x = Math.max(C, S),
              A = x + c.livingExpenseDiscretionaryMonthly + p;
            return {
              scbBase: $,
              scb: R,
              nsiAfterScb: M,
              scbActiveRate: v,
              scbTotalDebtCommitments: p,
              scbExpenseTotalMonthly: d,
              scbNetSurplusIncome: m,
              scbHem: C,
              scbReductionFactor: _,
              principalBase: h,
              userPmtBase: w,
              expenseTotalMonthly: A,
              livingExpenseSensitisedMonthly: x,
            };
          }
          static _calculateTotalExpense(e, t, n) {
            const { yearFrequency: r, monthFrequency: i } = e;
            return (
              (n.livingExpenseSensitisedMonthly =
                t.livingExpenseSensitisedMonthly),
              (n.expenseTotalMonthly = t.expenseTotalMonthly),
              (n.expenseTotalAnnual = s.$Z.convertToFrequency(
                t.expenseTotalMonthly,
                i,
                r,
              )),
              n
            );
          }
        }

/* ===== serviceable income | original pretty lines 25596-25643 ===== */
          static _calculateIncomeServiceability(e, t) {
            const { serviceabilityConfig: n } = e,
              r = Math.max(t - n.incomeServiceabilityAmount, 0),
              i = r * n.incomeServiceabilityFactor;
            return i;
          }
          static calculateServiceableIncome(e, t) {
            const n = t.expenseResult,
              r = e.serviceabilityConfig.allowNegativeServiceableIncome,
              i = t.applicantSummary.monthlyIncome.totalNetIncomeFactorAdjusted,
              s = i - n.expenseTotalMonthly - n.proposedConstructionLoanBuffer,
              o = r ? s : Math.max(s, 0),
              a = this._calculateIncomeServiceability(e, o),
              l = this._calcDebtServicingRatio(e, a, t),
              c = l.dsrNetIncome;
            return (
              (t.serviceableIncomeBase = o),
              (t.nsiFactorAdjusted = a),
              (t.debtServicingRatioNetIncome = c),
              (t.debtServicingRatioOutcome = l),
              (t.netServiceableIncomeMonthlyInterim = c),
              (t.netServiceableIncomeMonthly = c),
              t
            );
          }
          static _calcDebtServicingRatio(e, t, n) {
            const { serviceabilityConfig: i } = e;
            let s =
                n.expenseResult.totalSecuredLoanPmtMonthly *
                i.debtServicingRatioCoverage,
              o = t + s,
              a = o / i.debtServicingRatio,
              l = a - s,
              c = new r.t();
            return (
              (c.debtServicingRatio = i.debtServicingRatio),
              (c.debtServicingRatioCoverage = i.debtServicingRatioCoverage),
              (c.totalSecuredLoanPmtMonthly =
                n.expenseResult.totalSecuredLoanPmtMonthly),
              (c.netServiceableIncomeMonthly = t),
              (c.securedLoanPmt = s),
              (c.dsrTotalSurplusIncome = o),
              (c.dsrMaxPossibleMortgageDebt = a),
              (c.dsrNetIncome = l),
              c
            );
          }
        }

