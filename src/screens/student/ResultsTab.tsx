import React from 'react';
import { router } from 'expo-router';
import { useApp } from '../../ctx/AppContext';
import { ExamsRepo } from '../../db';
import { useCan } from '../../license/LicenseGate';
import { useLoad } from '../../lib/hooks';
import { fmtDate } from '../../lib/dates';
import { Badge, Card, Empty, ListItem, T } from '../../ui/kit';
import { Locked } from '../../ui/Locked';

export default function ResultsTab({ studentId }: { studentId: number }) {
  const { config } = useApp();
  const can = useCan();
  const [list] = useLoad(() => ExamsRepo.forStudent(studentId, config.grading), [studentId, config.grading]);
  if (!can('exams.results')) return <Locked what="Results" />;
  if (!list) return null;
  if (!list.length) return <Empty icon="ribbon" title="No results yet" text={`${config.terms.exam} marks will appear here once entered.`} />;
  return (
    <Card flush>
      {list.map(({ exam, result, classSize }, i) => (
        <ListItem key={exam.id} last={i === list.length - 1} onPress={() => router.push(`/exams/report?examId=${exam.id}&studentId=${studentId}` as any)} title={exam.name}
          sub={`${fmtDate(exam.start_date, true)}${result.position ? ` · position ${result.position}/${classSize}` : ''}`}
          trail={<>{<T bold size={15}>{result.percent}% · {result.grade}</T>}{result.complete ? <Badge status={result.passed ? 'paid' : 'failed'} label={result.passed ? 'Pass' : 'Fail'} /> : <Badge status="pending" label="Incomplete" />}</>} />
      ))}
    </Card>
  );
}
