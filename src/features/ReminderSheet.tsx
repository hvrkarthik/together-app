import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Platform, View } from 'react-native';

import { useT } from '@/cms';
import { formatWhen } from '@/lib/dates';
import { space } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Sheet } from '@/ui/Sheet';
import { Row } from '@/ui/Primitives';

interface Props {
  visible: boolean;
  current: number | null;
  onClose: () => void;
  onPick: (at: number | null) => void;
}

function at(daysFromNow: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, 0, 0, 0);
  return d.getTime();
}

function nextMonday9() {
  const d = new Date();
  const add = ((8 - d.getDay()) % 7) || 7;
  return at(add, 9);
}

export function ReminderSheet({ visible, current, onClose, onPick }: Props) {
  const t = useT();
  const [iosDate, setIosDate] = useState(new Date(Date.now() + 3_600_000));
  const [showIos, setShowIos] = useState(false);

  function pickNative() {
    const base = new Date(current ?? Date.now() + 3_600_000);
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: base,
        mode: 'date',
        minimumDate: new Date(),
        onChange: (_, date) => {
          if (!date) return;
          DateTimePickerAndroid.open({
            value: date,
            mode: 'time',
            onChange: (_e, time) => {
              if (!time) return;
              const final = new Date(date);
              final.setHours(time.getHours(), time.getMinutes(), 0, 0);
              onPick(final.getTime());
            },
          });
        },
      });
    } else {
      setShowIos(true);
    }
  }

  const later = Date.now() + 3 * 3_600_000;
  const options: { key: string; icon: string; ts: number }[] = [
    { key: 'later', icon: 'Clock', ts: later },
    { key: 'tomorrow', icon: 'Sunrise', ts: at(1, 9) },
    { key: 'nextWeek', icon: 'CalendarDays', ts: nextMonday9() },
  ];

  return (
    <Sheet visible={visible} onClose={onClose} title={t('reminder.title')}>
      <View style={{ backgroundColor: '#fff', borderRadius: 16, overflow: 'hidden' }}>
        {options.map((o) => (
          <Row flat key={o.key} icon={o.icon} color="amber" title={t(`reminder.presets.${o.key}`)} subtitle={formatWhen(o.ts)} onPress={() => onPick(o.ts)} />
        ))}
        {Platform.OS !== 'web' ? (
          <Row flat icon="CalendarClock" color="blue" title={t('reminder.pick')} onPress={pickNative} last={!current} />
        ) : null}
        {current ? <Row flat icon="BellOff" danger title={t('reminder.remove')} onPress={() => onPick(null)} last /> : null}
      </View>
      {showIos && Platform.OS === 'ios' ? (
        <View style={{ marginTop: space.md, gap: space.md }}>
          <DateTimePicker value={iosDate} mode="datetime" display="inline" minimumDate={new Date()} onChange={(_, d) => d && setIosDate(d)} />
          <Button label={t('reminder.set')} onPress={() => onPick(iosDate.getTime())} />
        </View>
      ) : null}
    </Sheet>
  );
}
