import React from 'react';
import { DateField, Field, SelectField, SwitchRow } from './kit';
import type { FieldDef } from '../config/types';

/** Renders one admission / profile field from its definition. Values are always strings ('1' / '' for switches). */
export function DynamicField({ def, value, onChange, error }: { def: FieldDef; value: string; onChange: (v: string) => void; error?: string }) {
  switch (def.type) {
    case 'date': return <DateField label={def.label} value={value} onChange={onChange} clearable required={def.required} />;
    case 'select': return <SelectField label={def.label} value={value} onChange={onChange} required={def.required} options={[{ value: '', label: '—' }, ...(def.options || []).map((o) => ({ value: o, label: o }))]} />;
    case 'switch': return <SwitchRow label={def.label} value={value === '1'} onChange={(v) => onChange(v ? '1' : '')} last />;
    case 'textarea': return <Field label={def.label} value={value} onChangeText={onChange} multiline required={def.required} error={error} />;
    case 'phone': return <Field label={def.label} value={value} onChangeText={onChange} keyboardType="phone-pad" required={def.required} error={error} />;
    case 'number': return <Field label={def.label} value={value} onChangeText={onChange} keyboardType="decimal-pad" required={def.required} error={error} />;
    default: return <Field label={def.label} value={value} onChangeText={onChange} required={def.required} error={error} />;
  }
}
