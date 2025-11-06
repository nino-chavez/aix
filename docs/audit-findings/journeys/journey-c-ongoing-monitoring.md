# Journey C: Ongoing Monitoring

**Journey Type**: Recurring Workflow  
**User Type**: Consultant/Agency  
**Goal**: Monitor client AEO performance over time

## Journey Steps

1. **Set Up Monitoring Schedule**
   - User wants to schedule recurring query executions
   - User looks for scheduling options
   - **Status**: ❌ **NOT IMPLEMENTED** (schema exists, no UI)
   - **Friction Points**:
     - No scheduling UI
     - Must manually execute queries repeatedly

2. **Execute Scheduled Queries**
   - Scheduled queries should execute automatically
   - **Status**: ❌ **NOT IMPLEMENTED**
   - **Friction Points**:
     - No automated execution
     - No execution history tracking

3. **Receive Notifications**
   - User wants notifications when queries complete
   - **Status**: ❌ **NOT IMPLEMENTED**
   - **Friction Points**:
     - No notification system
     - Must manually check status

4. **View Trends**
   - User navigates to Analytics page
   - User views citation trends over time
   - **Status**: ✅ Implemented
   - **Friction Points**:
     - No way to compare time periods
     - No way to set custom date ranges easily

5. **Identify Changes**
   - User identifies changes in citation patterns
   - User wants to investigate further
   - **Status**: ⚠️ **PARTIAL**
   - **Friction Points**:
     - No change detection alerts
     - No way to compare snapshots
     - No way to track specific domains over time

6. **Generate Reports**
   - User wants to generate periodic reports
   - User looks for report generation
   - **Status**: ⚠️ **PARTIAL** (scheduled reports exist, not client-facing)
   - **Friction Points**:
     - No client-facing reports
     - No automated report generation
     - No report templates

7. **Share Updates**
   - User wants to share updates with client
   - User looks for sharing options
   - **Status**: ❌ **NOT IMPLEMENTED**
   - **Friction Points**:
     - No way to share trends
     - No way to share reports
     - Must export and send manually

## Friction Points Summary

### Critical Friction Points (P0)
1. **No query scheduling**
   - Cannot schedule recurring executions
   - **Impact**: Critical - Blocks ongoing monitoring
   - **Recommendation**: Add scheduling UI and execution system

2. **No notifications**
   - No alerts when queries complete
   - **Impact**: High - Requires manual checking
   - **Recommendation**: Add notification system

3. **No client-facing reports**
   - Cannot generate periodic client reports
   - **Impact**: Critical - Blocks client communication
   - **Recommendation**: Add report generation

### High-Priority Friction Points (P1)
4. **No change detection**
   - Cannot detect changes in citation patterns
   - **Impact**: Medium - Reduces monitoring value
   - **Recommendation**: Add change detection and alerts

5. **No trend comparison**
   - Cannot compare time periods easily
   - **Impact**: Medium - Reduces analysis capability
   - **Recommendation**: Add time period comparison

6. **No automated reports**
   - Cannot automate report generation
   - **Impact**: Medium - Requires manual work
   - **Recommendation**: Add automated report generation

## Gaps Identified

1. **Missing Query Scheduling** (P0)
   - No scheduling UI
   - No automated execution
   - **Remediation Plan**: `../remediation-plans/P0-query-scheduling.md`

2. **Missing Notifications** (P1)
   - No notification system
   - No alerts
   - **Priority**: P1

3. **Missing Client Reports** (P0)
   - No client-facing reports
   - **Remediation Plan**: `../remediation-plans/P0-client-reports.md`

4. **Missing Change Detection** (P1)
   - No change alerts
   - No trend comparison
   - **Priority**: P1

5. **Missing Automated Reports** (P1)
   - No automated report generation
   - **Priority**: P1

## Recommendations

1. **Implement Query Scheduling**
   - Add scheduling UI
   - Support daily, weekly, monthly schedules
   - Add execution system

2. **Implement Notifications**
   - Add email notifications
   - Add in-app notifications
   - Support notification preferences

3. **Implement Client Reports**
   - Add PDF report generation
   - Support automated generation
   - Support scheduling

4. **Add Change Detection**
   - Detect citation pattern changes
   - Send alerts on significant changes
   - Track changes over time

5. **Add Trend Comparison**
   - Compare time periods
   - Show changes over time
   - Highlight significant changes

