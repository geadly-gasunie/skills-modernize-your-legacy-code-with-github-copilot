# Test Plan: COBOL Account Management System

This test plan covers the business logic of the current COBOL application in [src/cobol/](../src/cobol/) (see [README.md](./README.md) for the program design). It is intended for validation with business stakeholders and as the basis for later unit and integration tests in the Node.js version.

## How to Read This Plan

- **Expected Result** is the behavior the business expects. Where the expectation comes from the current implementation and no stakeholder decision has been recorded, the Comments column says so.
- **Actual Result** was recorded by running the compiled COBOL application (`build\accounts.exe`, GnuCOBOL 3.2.0) with scripted input on 2026-12-03. Each run starts a new process, so the balance starts at 1000.00.
- **Status** is `Pass` when the actual result matches the expected result, and `Fail` when it does not. A `Fail` is a defect or an open business decision that needs a stakeholder answer.
- Inputs are shown in the order they are entered. `Enter` means the user presses Enter with no value.

## Test Cases

| Test Case ID | Test Case Description | Pre-conditions | Test Steps | Expected Result | Actual Result | Status (Pass/Fail) | Comments |
|---|---|---|---|---|---|---|---|
| TC-01 | Main menu is displayed on start | Application compiled | 1. Start the application | Menu shows "Account Management System", options 1-4, and prompt "Enter your choice (1-4):" | Menu displayed as expected | Pass | |
| TC-02 | View balance on a fresh start shows the opening balance | Application freshly started (no earlier run in the same process) | 1. Enter `1`<br>2. Enter `4` | "Current balance: 001000.00" | "Current balance: 001000.00" | Pass | Opening balance is 1000.00 (business rule BR-02). |
| TC-03 | Exit ends the application | Application started | 1. Enter `4` | "Exiting the program. Goodbye!" and the application ends | Goodbye message shown; process exits with code 0 | Pass | |
| TC-04 | Menu choice `0` is rejected | Application started | 1. Enter `0`<br>2. Enter `4` | "Invalid choice, please select 1-4." Menu is shown again and the application keeps running | Invalid choice message shown; menu repeated; exit on `4` | Pass | |
| TC-05 | Menu choices `5` to `9` are rejected | Application started | 1. Enter `5` (repeat with `9`)<br>2. Enter `4` | "Invalid choice, please select 1-4." for each value | Invalid choice message shown for `5` and `9` | Pass | |
| TC-06 | Non-numeric menu choice is rejected | Application started | 1. Enter `a`<br>2. Enter `4` | "Invalid choice, please select 1-4." | Invalid choice message shown | Pass | |
| TC-07 | Empty menu entry is rejected | Application started | 1. Press Enter with no value<br>2. Enter `4` | "Invalid choice, please select 1-4." | Invalid choice message shown | Pass | |
| TC-08 | Menu is shown again after each operation | Application started | 1. Enter `1`<br>2. Enter `4` | Menu is displayed again after the balance is shown, before the next choice | Menu repeated after the balance display | Pass | |
| TC-09 | Credit a normal amount | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `250.00`<br>3. Enter `4` | "Amount credited. New balance: 001250.00" | "Amount credited. New balance: 001250.00" | Pass | Business rules BR-05, BR-06. |
| TC-10 | Credit amount is added to the balance and kept for later operations | Balance is 1000.00 | 1. Enter `2`, then `100`<br>2. Enter `2`, then `200`<br>3. Enter `1`<br>4. Enter `4` | After the two credits, view balance shows 1300.00 | Credit messages show 1100.00 and 1300.00; view shows 001300.00 | Pass | Balance persists across operations within one run (BR-03). |
| TC-11 | Credit the smallest amount (0.01) | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `0.01`<br>3. Enter `4` | "Amount credited. New balance: 001000.01" | "Amount credited. New balance: 001000.01" | Pass | |
| TC-12 | Credit of zero is accepted and leaves the balance unchanged | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `0`<br>3. Enter `4` | "Amount credited. New balance: 001000.00" | "Amount credited. New balance: 001000.00" | Pass | Current behavior. Stakeholders should confirm whether a zero credit should be rejected. |
| TC-13 | Credit with more than two decimals is truncated, not rounded | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `10.999`<br>3. Enter `4` | Balance increases by 10.99 (truncated) | Balance shows 001010.99 | Pass | Current behavior, no stated rule. Stakeholders should confirm the rounding policy (truncation vs. rounding). |
| TC-14 | Non-numeric credit amount is rejected | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `abc`<br>3. Enter `1`<br>4. Enter `4` | Error message such as "Invalid amount". Balance stays at 1000.00 and no credit is reported | Message "Amount credited. New balance: 001000.00" is shown; balance stays 1000.00 | Fail | Defect. The non-numeric input is treated as 0 and reported as a successful credit. Needs an input validation rule. |
| TC-15 | Negative credit amount is rejected | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `-50`<br>3. Enter `1`<br>4. Enter `4` | Error message. Balance stays at 1000.00 | Balance becomes 1050.00 (the sign is dropped and 50.00 is credited) | Fail | Defect. Business rule BR-06 states negative amounts cannot be entered, but the ACCEPT field takes the absolute value. |
| TC-16 | Credit amount above the field limit is not applied silently | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `1000000`<br>3. Enter `1`<br>4. Enter `4` | Error message. Balance stays at 1000.00 | Message "Amount credited. New balance: 001000.00". Amount of 1,000,000 is stored as 0.00 | Fail | Defect. The 7-digit amount is truncated to 0.00 and reported as a successful credit. Stakeholders should decide the maximum credit amount. |
| TC-17 | Balance overflow is handled | Balance is 501000.00 after a credit of 500000 | 1. Enter `2`, then `500000` (balance becomes 501000.00)<br>2. Enter `2`, then `500000`<br>3. Enter `1`<br>4. Enter `4` | Error message. Balance stays at 501000.00 (or the business defines a maximum balance) | Message "Amount credited. New balance: 001000.00". Balance resets to 1000.00 and 500,000 is lost | Fail | Defect. The `ADD` statement has no size-error handling, so the high-order digits are dropped. Stakeholders must define the maximum balance. |
| TC-18 | Credit that exceeds the maximum balance is handled | Balance is 1000.00 | 1. Enter `2`<br>2. Enter `999999.99`<br>3. Enter `1`<br>4. Enter `4` | Error message, or a balance of 999999.99 is stored if the sum is within the limit. The shown balance must match the amount credited | Balance shows 000999.90 | Fail | Defect. The total (1,000,999.99) exceeds the balance limit, and the result is neither rejected nor the expected value. This needs investigation together with TC-17. |
| TC-19 | Debit a normal amount | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `500`<br>3. Enter `1`<br>4. Enter `4` | "Amount debited. New balance: 000500.00" and view shows 000500.00 | "Amount debited. New balance: 000500.00"; view shows 000500.00 | Pass | Business rules BR-08, BR-09. |
| TC-20 | Debit the full balance is allowed | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `1000.00`<br>3. Enter `1`<br>4. Enter `4` | "Amount debited. New balance: 000000.00" | "Amount debited. New balance: 000000.00" | Pass | Business rule BR-08 (balance equal to amount is allowed). |
| TC-21 | Debit above the balance is rejected | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `1000.01`<br>3. Enter `1`<br>4. Enter `4` | "Insufficient funds for this debit." Balance stays at 1000.00 | "Insufficient funds for this debit."; view shows 001000.00 | Pass | Business rules BR-08, BR-09. Covers the one-cent overdraft case. |
| TC-22 | Debit of zero | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `0`<br>3. Enter `4` | Balance stays at 1000.00 | "Amount debited. New balance: 001000.00" | Pass | Current behavior. Stakeholders should confirm whether a zero debit should be rejected. |
| TC-23 | Non-numeric debit amount is rejected | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `xyz`<br>3. Enter `1`<br>4. Enter `4` | Error message. Balance stays at 1000.00 | "Amount debited. New balance: 001000.00" is shown | Fail | Defect. Non-numeric input is treated as 0 and reported as a successful debit. |
| TC-24 | Negative debit amount is rejected | Balance is 1000.00 | 1. Enter `3`<br>2. Enter `-100`<br>3. Enter `1`<br>4. Enter `4` | Error message. Balance stays at 1000.00 | "Amount debited. New balance: 000900.00". Balance becomes 900.00 | Fail | Defect. The sign is dropped, so the input is applied as a debit of 100.00 instead of being rejected. |
| TC-25 | Debit after a credit uses the updated balance | Balance is 1000.00 | 1. Enter `2`, then `100` (balance 1100.00)<br>2. Enter `3`, then `1100`<br>3. Enter `1`<br>4. Enter `4` | Debit succeeds and the balance is 0.00 | "Amount debited. New balance: 000000.00" | Pass | Business rule BR-03. |
| TC-26 | Debit and credit in sequence | Balance is 1000.00 | 1. Enter `3`, then `300` (balance 700.00)<br>2. Enter `2`, then `50` (balance 750.00)<br>3. Enter `1`<br>4. Enter `4` | Balance is 750.00 | Debit shows 000700.00; credit shows 000750.00; view shows 000750.00 | Pass | Business rule BR-03. |
| TC-27 | Balance resets to the opening balance on a new run | Application has been run and a credit of 250.00 made in an earlier run | 1. Start the application<br>2. Enter `1`<br>3. Enter `4` | Balance shows 1000.00, not the amount from the earlier run | Balance shows 001000.00 in every run | Pass | Current behavior, business rule BR-04. Stakeholders must confirm whether balances must persist between runs before the Node.js version is built. |

## Summary

| Result | Count |
|---|---|
| Pass | 20 |
| Fail | 7 |

The seven `Fail` cases are TC-14, TC-15, TC-16, TC-17, TC-18, TC-23, and TC-24. All are defects in input validation or amount handling, and each needs a stakeholder decision on the expected behavior.

## Business Rules Referenced

| Rule | Description | Source |
|---|---|---|
| BR-02 | The balance starts at 1000.00 on each run. | [data.cob](../src/cobol/data.cob) (`STORAGE-BALANCE VALUE 1000.00`) |
| BR-03 | Credits and debits change the balance, and later operations in the same run use the updated balance. | [operations.cob](../src/cobol/operations.cob) |
| BR-04 | The balance is held in memory only and is not persisted. | [data.cob](../src/cobol/data.cob) |
| BR-05 | Credits are always accepted, with no maximum beyond the field size. | [operations.cob](../src/cobol/operations.cob) (`CREDIT` branch) |
| BR-06 | Amounts are unsigned `PIC 9(6)V99`, so they range from 0.00 to 999,999.99. Negative values are not meant to be entered. | [operations.cob](../src/cobol/operations.cob) (`AMOUNT`) |
| BR-08 | A debit succeeds only when the balance is at least the amount. | [operations.cob](../src/cobol/operations.cob) (`DEBIT` branch) |
| BR-09 | A rejected debit leaves the balance unchanged and shows "Insufficient funds for this debit." | [operations.cob](../src/cobol/operations.cob) (`DEBIT` branch) |

The business rules are the ones in the [README](./README.md#business-rules). Each rule ID above is referenced by the test cases.

## Open Questions for Stakeholders

1. Should zero-value credits and debits be rejected (TC-12, TC-22)?
2. Should decimal amounts be truncated or rounded (TC-13)?
3. What is the maximum credit amount and the maximum balance (TC-16, TC-17, TC-18)?
4. Should invalid or negative amounts show an error instead of being accepted (TC-14, TC-15, TC-23, TC-24)?
5. Must balances persist between runs for the Node.js version (TC-27)?
