# Campus Early Support — 10-Minute Presentation Script

Team 113 · ServiceNow Virtual Co-Innovation Day, Track 2

Launch URL: `http://127.0.0.1:3000` (Start on Student Home as **Rahul**, LMS off, zero requests).

## 0–1 min · Opening & Framing
- Say: *"Rahul's attendance fell from 94% to 69%. His college can see the change. Only Rahul can explain what happened."*
- Point out: **Synthetic demo** badge, clean student portal (`Home`), **Urgent help** always reachable, and **Attendance access is off** before consent (no hidden score or automatic alert).
- Click **Skip tour** (if visible).

## 1–3 min · Separate LMS Consent & Transparent Calculation
- Click **Review LMS access** -> opens separate **Campus LMS · Simulation** screen (read-only weekly attendance %, excludes grades/messages/browsing/contacts).
- Click **Allow read-only attendance** -> returns to **Home**.
- Show the chart: **94%** personal baseline, **69%** latest (Week 7), **Week 5** possible onset, **Week 6** first threshold crossing, **Sustained change**, and **zero automatically created tickets**.
- Click **Show as table** to show exact accessible values, then click **How was this calculated?** and **Why am I seeing this?** to show observed facts vs unknowns vs alternative explanations.

## 3–5 min · Clarification, Minimal Sharing & Desk Isolation
- Click **Find support** in the left navigation.
- Click **Family responsibilities** (note nothing is preselected; Counselling remains unchecked).
- Check **Academic Flexibility Desk** and **Financial Aid Desk**. Leave Context Capsule sharing off.
- Point to **Per-recipient sharing preview**: each desk sees only `STU-1041`, its own service, and the selected action — no family reason, no check-ins, no attendance chart.
- Click **Confirm and send selected requests** -> creates two independent IDs (`CES-101`, `CES-102`).
- Click **Track in My requests** to show both open requests.
- Open **Presenter** -> switch **Simulated role** to **Desk staff** (`Academic Flexibility Desk`) and click **Hide presenter bar**.
- Show **CES-101** in the queue — point out `CES-102` (Financial Aid) and Rahul's family story are completely absent.

## 5–6 min · Closed-Loop Student Confirmation
- As **Desk staff** (`Academic Flexibility Desk`), click **Accept and set In progress**.
- Enter outcome: `Lab submission extended to Friday. The second assessment still needs review.` and click **Send outcome to student**.
- Open **Presenter** -> switch **Simulated role** back to **Student**, click **My requests**.
- On **CES-101**, under **Did you get the help you needed?**, click **Partly**.
- Point out: **CES-101** moves to **Reopened** under the **same case ID** with preserved timeline, while **CES-102** (Financial Aid) remains completely unaffected.

## 6–7 min · Coverage Across Profiles
- In **Presenter**, switch **Simulated student** to **Meera** -> allow or inspect LMS: **Insufficient evidence** (2 weeks only), yet **Find support** and all desks work immediately with no automatic buddy matching.
- Briefly mention **Kavya** (steady 92% attendance, voluntary Financial Aid request) and **Arjun** (strong attendance, Communication Lab & Career Mentor for interview practice without any warning).

## 7–8 min · ServiceNow Architecture Mapping & Pilot Metrics
- Explain the boundary: `DemoWorkflowAdapter` maps cleanly to a ServiceNow Case/custom record, Assignment group, Assigned agent, Follow-up workflow, Resolution/Feedback, and Submission token correlation ID.
- Switch **Simulated role** to **Services manager** and toggle the **12-student synthetic operations dataset** to show aggregate response time, reopen rate, confirmed Yes rate, and small-cell suppression (`n < 5`).

## 8–10 min · Questions & Closing
- Close with: *"A closed ticket tells us the desk finished its work. The student tells us whether it helped."*
