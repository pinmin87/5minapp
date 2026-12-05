// components/admin/AdminChatTab.tsx
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

export default function AdminChatTab({ users, showBanner }: any) {
  const [convos, setConvos] = useState<any[]>([]);
  const [selectedConvo, setSelectedConvo] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const profileMap: Record<string, any> = {};
  users.forEach((u: any) => { profileMap[u.id] = u; });

  const fetchConversations = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });
    setConvos(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const openConversation = async (c: any) => {
    setSelectedConvo(c);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', c.id)
      .order('created_at', { ascending: true });
    setMessages(data || []);
  };

  const handleSendAdminReply = async () => {
    if (!replyText.trim() || !selectedConvo) return;
    setSending(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const adminId = session?.user?.id;
      const msgContent = `[5minute Support] ${replyText.trim()}`;

      const { error } = await supabase.from('messages').insert({
        conversation_id: selectedConvo.id,
        sender_id: adminId,
        content: msgContent,
      });
      if (error) throw error;

      await supabase
        .from('conversations')
        .update({ last_message: msgContent, updated_at: new Date().toISOString() })
        .eq('id', selectedConvo.id);

      setReplyText('');
      await openConversation(selectedConvo);
      await fetchConversations();
    } catch (err: any) {
      showBanner('error', `❌ Reply failed: ${err.message}`);
    } finally {
      setSending(false);
    }
  };

  if (selectedConvo) {
    const buyer = profileMap[selectedConvo.buyer_id];
    const seller = profileMap[selectedConvo.seller_id];
    return (
      <View style={styles.container}>
        <View style={styles.chatHeader}>
          <TouchableOpacity onPress={() => setSelectedConvo(null)} style={styles.backBtn}>
            <Text style={styles.backTxt}>← All Threads</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.chatTitle} numberOfLines={1}>{selectedConvo.job_title || 'Support / Inquiry'}</Text>
            <Text style={styles.chatSub} numberOfLines={1}>
              {buyer?.display_name || buyer?.full_name || 'User'} ↔ {seller?.display_name || seller?.full_name || 'Support'}
            </Text>
          </View>
        </View>

        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 30 }}>
          {messages.length === 0 ? (
            <Text style={styles.emptyTxt}>No messages in this thread yet.</Text>
          ) : (
            messages.map((m) => {
              const isSupport = (m.content || '').startsWith('[5minute Support]');
              const sender = profileMap[m.sender_id];
              return (
                <View key={m.id} style={[styles.msgBubble, isSupport ? styles.msgAdmin : styles.msgUser]}>
                  <Text style={styles.msgSender}>
                    {isSupport ? '🛡️ 5minute Official Support' : (sender?.display_name || sender?.full_name || 'User')}
                  </Text>
                  <Text style={styles.msgBody}>{m.content}</Text>
                </View>
              );
            })
          )}
        </ScrollView>

        <View style={styles.replyBar}>
          <TextInput
            style={styles.replyInput}
            placeholder="Reply as 5minute Official Support..."
            placeholderTextColor="#94A3B8"
            value={replyText}
            onChangeText={setReplyText}
          />
          <TouchableOpacity style={styles.sendBtn} onPress={handleSendAdminReply} disabled={sending}>
            {sending ? <ActivityIndicator size="small" color="#1E1E1E" /> : <Text style={styles.sendBtnTxt}>Send</Text>}
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
      <Text style={styles.sectionTitle}>User Feedback & Support Inbox ({convos.length})</Text>
      {loading ? (
        <ActivityIndicator color="#FDCB02" style={{ marginTop: 30 }} />
      ) : convos.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={{ fontSize: 36, marginBottom: 10 }}>💬</Text>
          <Text style={styles.emptyTxt}>No conversations or feedback messages yet.</Text>
        </View>
      ) : (
        convos.map((c) => {
          const buyer = profileMap[c.buyer_id];
          const seller = profileMap[c.seller_id];
          return (
            <TouchableOpacity key={c.id} style={styles.threadCard} onPress={() => openConversation(c)}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                <Text style={styles.threadTopic} numberOfLines={1}>{c.job_title || 'General Inquiry'}</Text>
                <Text style={styles.openLink}>Reply →</Text>
              </View>
              <Text style={styles.threadParties}>
                👤 {buyer?.display_name || buyer?.full_name || 'Buyer'}  •  🛠️ {seller?.display_name || seller?.full_name || 'Provider / Admin'}
              </Text>
              <Text style={styles.lastMsg} numberOfLines={2}>{c.last_message || 'Tap to view messages'}</Text>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  sectionTitle: { fontSize: 13, fontWeight: '900', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 },
  emptyBox: { alignItems: 'center', marginTop: 60 },
  emptyTxt: { fontSize: 14, fontWeight: '700', color: '#94A3B8', textAlign: 'center' },
  threadCard: { backgroundColor: '#FFF', padding: 16, borderRadius: 12, borderWidth: 1, borderColor: '#E2E8F0', marginBottom: 12 },
  threadTopic: { flex: 1, fontSize: 15, fontWeight: '900', color: '#1E293B', marginRight: 10 },
  openLink: { fontSize: 12, fontWeight: '900', color: '#D97706' },
  threadParties: { fontSize: 12, color: '#64748B', marginBottom: 6 },
  lastMsg: { fontSize: 13, color: '#334155', backgroundColor: '#F8FAFC', padding: 10, borderRadius: 8 },
  chatHeader: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: '#FFF', borderBottomWidth: 1, borderColor: '#E2E8F0' },
  backBtn: { paddingVertical: 6, paddingHorizontal: 10, backgroundColor: '#F1F5F9', borderRadius: 6 },
  backTxt: { fontSize: 12, fontWeight: '800', color: '#1E293B' },
  chatTitle: { fontSize: 14, fontWeight: '900', color: '#1E293B' },
  chatSub: { fontSize: 11, color: '#64748B' },
  msgBubble: { padding: 12, borderRadius: 10, marginBottom: 10, maxWidth: '85%' },
  msgUser: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', alignSelf: 'flex-start' },
  msgAdmin: { backgroundColor: '#FEF9C3', borderWidth: 1, borderColor: '#FDCB02', alignSelf: 'flex-end' },
  msgSender: { fontSize: 10, fontWeight: '900', color: '#64748B', marginBottom: 4 },
  msgBody: { fontSize: 13, color: '#1E293B', lineHeight: 19 },
  replyBar: { flexDirection: 'row', padding: 12, backgroundColor: '#FFF', borderTopWidth: 1, borderColor: '#E2E8F0', gap: 10 },
  replyInput: { flex: 1, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, color: '#1E293B' },
  sendBtn: { backgroundColor: '#FDCB02', paddingHorizontal: 18, justifyContent: 'center', borderRadius: 8 },
  sendBtnTxt: { fontSize: 13, fontWeight: '900', color: '#1E1E1E' }
});