import React from 'react';
import { Platform, Text, View } from 'react-native';
import { C, fontFamily } from '../lib/theme';
import { fmtDate } from '../lib/dates';

const SERIF = Platform.select({ ios: 'Georgia', default: 'serif' });
const GOLD = '#B8902F';

/** On-screen preview of the printed certificate (same structure: double border, title, name, seal, serial). */
export function CertificatePreview({ org, kind, name, regNo, unitLabel, statement, date, serial }: { org: string; kind: string; name: string; regNo?: string; unitLabel?: string; statement?: string; date: string; serial?: string }) {
  return (
    <View style={{ borderWidth: 5, borderColor: C.primary, borderRadius: 6, padding: 4, backgroundColor: '#fff' }}>
      <View style={{ borderWidth: 1.5, borderColor: GOLD, padding: 16, alignItems: 'center', backgroundColor: '#FFFEFB' }}>
        <Text style={{ fontFamily: fontFamily.bold, fontSize: 11, letterSpacing: 3, color: C.deep, textTransform: 'uppercase', textAlign: 'center' }} numberOfLines={2}>{org}</Text>
        <Text style={{ fontFamily: SERIF, fontSize: 22, letterSpacing: 1.5, color: C.primary, textTransform: 'uppercase', textAlign: 'center', marginTop: 8 }}>{kind || 'Certificate'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 8 }}><View style={{ width: 44, height: 1.5, backgroundColor: GOLD }} /><View style={{ width: 8, height: 8, backgroundColor: GOLD, transform: [{ rotate: '45deg' }] }} /><View style={{ width: 44, height: 1.5, backgroundColor: GOLD }} /></View>
        <Text style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 12, color: C.faint }}>This certificate is proudly presented to</Text>
        <Text style={{ fontFamily: SERIF, fontStyle: 'italic', fontWeight: '700', fontSize: 24, color: C.ink, marginTop: 6, paddingHorizontal: 14, paddingBottom: 2, borderBottomWidth: 1.5, borderBottomColor: GOLD, textAlign: 'center' }}>{name || 'Student name'}</Text>
        {regNo || unitLabel ? <Text style={{ fontFamily: fontFamily.regular, fontSize: 11, color: C.faint, marginTop: 6, textAlign: 'center' }}>{[regNo, unitLabel].filter(Boolean).join(' · ')}</Text> : null}
        <Text style={{ fontFamily: fontFamily.regular, fontSize: 12.5, lineHeight: 19, color: '#3A3558', textAlign: 'center', marginTop: 10 }}>{statement || 'in recognition of having successfully fulfilled the requirements of this institute.'}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 18 }}>
          <View style={{ flex: 1, alignItems: 'center' }}><Text style={{ fontFamily: fontFamily.bold, fontSize: 11 }}>{fmtDate(date, true)}</Text><View style={{ height: 1, alignSelf: 'stretch', backgroundColor: C.ink, marginTop: 3, marginHorizontal: 6 }} /><Text style={{ fontFamily: fontFamily.regular, fontSize: 9.5, color: C.faint, marginTop: 2 }}>Date of issue</Text></View>
          <View style={{ width: 62, height: 62, borderRadius: 31, borderWidth: 2.5, borderColor: GOLD, backgroundColor: '#F6E7B5', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20, color: '#7A5A10' }}>✦</Text><Text style={{ fontFamily: fontFamily.bold, fontSize: 6.5, letterSpacing: 1, color: '#7A5A10' }}>OFFICIAL SEAL</Text></View>
          <View style={{ flex: 1, alignItems: 'center' }}><View style={{ height: 14 }} /><View style={{ height: 1, alignSelf: 'stretch', backgroundColor: C.ink, marginTop: 3, marginHorizontal: 6 }} /><Text style={{ fontFamily: fontFamily.regular, fontSize: 9.5, color: C.faint, marginTop: 2 }}>Principal / Director</Text></View>
        </View>
        {serial ? <Text style={{ fontFamily: fontFamily.regular, fontSize: 9.5, letterSpacing: 1, color: C.faint, marginTop: 12 }}>CERTIFICATE NO. <Text style={{ fontFamily: fontFamily.bold, color: C.ink }}>{serial}</Text></Text> : null}
      </View>
    </View>
  );
}
