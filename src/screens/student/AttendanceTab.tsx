import React, { useState } from 'react';
import { View } from 'react-native';
import { useApp } from '../../ctx/AppContext';
import { AttendanceRepo } from '../../db';
import { ATT_LABEL, AttStatus, isLow } from '../../services/attendance';
import { addMonthsYm, fmtDate, fmtMonth, monthRange, thisMonth } from '../../lib/dates';
import { useLoad } from '../../lib/hooks';
import { pct } from '../../lib/format';
import { Badge, Card, Chips, Empty, ListItem, Muted, ProgressBar, Row, T } from '../../ui/kit';
import { C, TONES } from '../../lib/theme';

export default function AttendanceTab({ studentId }: { studentId: number }) {
  const { config } = useApp();
  const [ym, setYm] = useState(thisMonth());
  const [from, to] = monthRange(ym);
  const [sum] = useLoad(() => AttendanceRepo.studentSummary(studentId, from, to, config.attendance), [studentId, ym]);
  const [rows] = useLoad(() => AttendanceRepo.studentRange(studentId, from, to), [studentId, ym]);
  const months = [0, 1, 2, 3, 4, 5].map((i) => addMonthsYm(thisMonth(), -i));
  const low = sum ? isLow(sum.percent, config.attendance.minPercent) : false;
  return (
    <>
      <Chips value={ym} onChange={setYm} items={months.map((m) => [m, fmtMonth(m, true)] as [string, string])} />
      {sum && sum.total ? (
        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><T bold size={26} color={low ? C.danger : C.ink}>{pct(sum.percent)}</T><Muted>{sum.total} days marked</Muted></Row>
          <ProgressBar value={sum.percent ?? 0} color={low ? C.danger : C.success} />
          {low ? <T size={12.5} bold color={C.danger} style={{ marginTop: 8 }}>Below the required {config.attendance.minPercent}%</T> : null}
          <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
            {([['Present', sum.present, 'mint'], ['Late', sum.late, 'peach'], ['Absent', sum.absent, 'rose'], ['Leave', sum.leave, 'sky']] as const).map(([l, n, tone]) => (
              <View key={l} style={{ alignItems: 'center', flex: 1 }}><T bold size={18} color={TONES[tone].fg}>{n}</T><Muted>{l}</Muted></View>
            ))}
          </Row>
        </Card>
      ) : <Empty icon="checkmark-done" title="No attendance" text={`Nothing marked in ${fmtMonth(ym)}.`} />}
      {(rows || []).length ? (
        <Card flush>
          {(rows || []).map((r, i) => <ListItem key={`${r.date}-${r.unit_id}`} last={i === (rows || []).length - 1} title={fmtDate(r.date)} trail={<Badge status={r.status === 'P' ? 'present' : r.status === 'A' ? 'absent' : r.status === 'L' ? 'late' : 'leave'} label={ATT_LABEL[r.status as AttStatus] || r.status} />} />)}
        </Card>
      ) : null}
    </>
  );
}
