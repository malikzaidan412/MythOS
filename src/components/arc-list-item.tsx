import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Arc } from '@/core/mythos';

type ArcListItemProps = {
  arc: Arc;
  href: {
    pathname: '/platform/arc/[id]' | '/workbench/arc/[id]';
    params: { id: string };
  };
  actionLabel?: string;
};

export function ArcListItem({ arc, href, actionLabel = 'Open' }: ArcListItemProps) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.title}>{arc.title}</Text>
          <Text style={styles.action}>{actionLabel}</Text>
        </View>
        {arc.description ? <Text style={styles.body}>{arc.description}</Text> : null}
        <View style={styles.metaRow}>
          <Text style={styles.badge}>Scale {arc.scale}</Text>
          {arc.startDate || arc.endDate ? (
            <Text style={styles.meta}>
              {[arc.startDate, arc.endDate].filter(Boolean).join(' - ')}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderColor: '#d9dde5',
    borderRadius: 10,
    backgroundColor: '#ffffff',
    padding: 14,
    gap: 8,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  title: {
    color: '#111827',
    flex: 1,
    fontSize: 17,
    fontWeight: '700',
  },
  action: {
    color: '#2563eb',
    fontSize: 13,
    fontWeight: '700',
  },
  body: {
    color: '#4b5563',
    fontSize: 14,
    lineHeight: 20,
  },
  metaRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  badge: {
    backgroundColor: '#eef2ff',
    borderRadius: 6,
    color: '#3730a3',
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
    paddingHorizontal: 8,
    paddingVertical: 3,
    textTransform: 'uppercase',
  },
  meta: {
    color: '#6b7280',
    fontSize: 12,
  },
});
