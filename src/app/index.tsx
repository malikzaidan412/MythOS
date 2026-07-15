import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ResponseCard } from '@/components/ResponseCard';
import { supabase } from '@/lib/supabase';

const DEFAULT_MESSAGE = 'Say hello from MythOS.';

// Shape returned by the `companion-test` Edge Function on success.
type CompanionResponse = {
  reply: string;
};

export default function CompanionTestScreen() {
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [reply, setReply] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canSend = message.trim().length > 0 && !loading;

  async function handleSend() {
    if (!canSend) {
      return;
    }

    setLoading(true);
    setError(null);
    setReply(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke<CompanionResponse>(
        'companion-test',
        { body: { message: message.trim() } }
      );

      if (fnError) {
        throw fnError;
      }

      if (!data?.reply) {
        throw new Error('The function returned an unexpected response.');
      }

      setReply(data.reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.container}>
          <Text style={styles.heading}>Companion Test</Text>
          <Text style={styles.subheading}>
            Sends your message through a Supabase Edge Function to OpenAI and shows the reply.
          </Text>

          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Type a message…"
            placeholderTextColor="#98a2b3"
            multiline
            editable={!loading}
          />

          <Pressable
            style={[styles.button, !canSend && styles.buttonDisabled]}
            onPress={handleSend}
            disabled={!canSend}
          >
            <Text style={styles.buttonText}>{loading ? 'Sending…' : 'Send'}</Text>
          </Pressable>

          <ResponseCard loading={loading} error={error} reply={reply} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
    padding: 20,
    gap: 16,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: '#101828',
  },
  subheading: {
    fontSize: 14,
    lineHeight: 20,
    color: '#667085',
  },
  input: {
    minHeight: 88,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#d0d5dd',
    padding: 14,
    fontSize: 16,
    color: '#101828',
    textAlignVertical: 'top',
    backgroundColor: '#ffffff',
  },
  button: {
    backgroundColor: '#208AEF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonDisabled: {
    backgroundColor: '#a4c9f2',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
