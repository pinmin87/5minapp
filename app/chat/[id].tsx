// app/chat/[id].tsx (内置防跳单拦截 + Carsome 黄统一主题)
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Image, Keyboard, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../lib/supabase';

// 🛡️ 防跳单核心检测引擎：拦截手机号（含新马 +60/+65/01x）、微信号、WhatsApp、邮箱及外部链接
const detectOffPlatformContact = (text: string): string | null => {
  const cleaned = text.replace(/[\s\-().]/g, '');

  // 1. 拦截新马手机号 (010-019, +60, +65) 或连续 7 位以上数字（含中文数字谐音防绕过）
  if (/(\+?60|\+?65|01\d)\d{6,9}/.test(cleaned) || /\d{7,}/.test(cleaned)) {
    return 'Phone numbers are not allowed before an order is confirmed.';
  }

  // 2. 拦截邮箱地址
  if (/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(text)) {
    return 'Email addresses cannot be shared in pre-order chat.';
  }

  // 3. 拦截 WhatsApp / WeChat / Telegram / 外部网址导流
  const offPlatformRegex = /(whatsapp|whatapps|wasap|wa\.me|wechat|weixin|微信|加我|私聊|telegram|t\.me|instagram|ig\s*:|facebook|fb\s*:|http:\/\/|https:\/\/|www\.)/i;
  if (offPlatformRegex.test(text)) {
    return 'Sharing external contact apps (WhatsApp, WeChat, social handles, or links) is prohibited to protect both buyer and provider.';
  }

  return null;
};

export default function ChatRoomScreen() {
  const { id } = useLocalSearchParams();
  const [messages, setMessages] = useState<any[]>([]);
  const [inputText, setInputText] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [warningBanner, setWarningBanner] = useState<string | null>(null);

  const [profilesMap, setProfilesMap] = useState<Record<string, any>>({});
  const [otherUser, setOtherUser] = useState<any>(null);

  const scrollViewRef = useRef<ScrollView>(null);

  const scrollDown = () => setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/inbox');
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) setUserId(session.user.id);
    });
  }, []);

  useEffect(() => {
    if (!id || !userId) return;

    const fetchChatData = async () => {
      const { data: convo } = await supabase.from('conversations').select('*').eq('id', id).single();
      if (convo) {
        const { data: profiles } = await supabase.from('profiles').select('*').in('id', [convo.buyer_id, convo.seller_id]);
        const pMap: Record<string, any> = {};
        let other = null;
        if (profiles) {
          profiles.forEach(p => {
            pMap[p.id] = p;
            if (p.id !== userId) other = p;
          });
        }
        setProfilesMap(pMap);
        setOtherUser(other);
      }

      const { data: msgData, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true });

      if (!error && msgData) {
        const formatted = msgData.map(m => ({
          id: m.id,
          text: m.content,
          senderId: m.sender_id,
          isMe: m.sender_id === userId,
          time: new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }));
        setMessages(formatted);
        scrollDown();
      }
    };

    fetchChatData();

    const channel = supabase
      .channel(`room_${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${id}` }, (payload) => {
        const newMsg = payload.new;
        if (newMsg.sender_id === userId) return;

        const formatted = {
          id: newMsg.id,
          text: newMsg.content,
          senderId: newMsg.sender_id,
          isMe: false,
          time: new Date(newMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setMessages(prev => [...prev, formatted]);
        scrollDown();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, userId]);

  const handleSend = async () => {
    if (!inputText.trim() || !userId) return;
    const textToSend = inputText.trim();

    // 🛡️ 发送前强制执行防跳单检测
    const violationReason = detectOffPlatformContact(textToSend);
    if (violationReason) {
      setWarningBanner(violationReason);
      Alert.alert('⚠️ Safety Policy Alert', violationReason);
      return;
    }

    setWarningBanner(null);
    setInputText('');
    Keyboard.dismiss();

    const tempId = 'temp-' + Date.now();
    setMessages(prev => [
      ...prev,
      {
        id: tempId,
        text: textToSend,
        senderId: userId,
        isMe: true,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    scrollDown();

    const { error } = await supabase.from('messages').insert([
      {
        conversation_id: id,
        sender_id: userId,
        content: textToSend
      }
    ]);

    if (!error) {
      await supabase
        .from('conversations')
        .update({
          last_message: textToSend,
          updated_at: new Date().toISOString()
        })
        .eq('id', id);
    }
  };

  const renderAvatar = (uId: string) => {
    const userProfile = profilesMap[uId];
    if (userProfile?.avatar_url) {
      return <Image source={{ uri: userProfile.avatar_url }} style={styles.avatarImg} />;
    }
    const initial = userProfile?.display_name
      ? userProfile.display_name.substring(0, 1).toUpperCase()
      : userProfile?.full_name
      ? userProfile.full_name.substring(0, 1).toUpperCase()
      : '5m';
    return (
      <View style={styles.avatarPlaceholder}>
        <Text style={styles.avatarTxt}>{initial}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex1} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <TouchableOpacity onPress={handleGoBack} style={styles.backBtn}>
            <Text style={styles.backTxt}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{otherUser?.display_name || otherUser?.full_name || 'Contact'}</Text>
            <View style={styles.onlineRow}>
              <View style={styles.onlineDot} />
              <Text style={styles.onlineTxt}>Online</Text>
            </View>
          </View>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView ref={scrollViewRef} style={styles.chatContainer} contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator={false}>
          <View style={styles.securityNotice}>
            <Text style={styles.securityNoticeTxt}>
              🔒 For your payment protection, keep all communication and bookings inside 5minute. Sharing phone numbers or WhatsApp is blocked.
            </Text>
          </View>

          {messages.map((msg) => (
            <View key={msg.id} style={[styles.messageRow, msg.isMe ? styles.messageRowMe : styles.messageRowThem]}>
              {!msg.isMe && renderAvatar(msg.senderId)}

              <View style={styles.bubbleWrapper}>
                <View style={[styles.bubble, msg.isMe ? styles.bubbleMe : styles.bubbleThem]}>
                  <Text style={[styles.messageText, msg.isMe ? { color: '#1E1E1E', fontWeight: '600' } : { color: '#1E293B' }]}>
                    {msg.text}
                  </Text>
                </View>
                <Text style={[styles.timeTxt, msg.isMe ? styles.timeTxtMe : styles.timeTxtThem]}>{msg.time}</Text>
              </View>

              {msg.isMe && renderAvatar(msg.senderId)}
            </View>
          ))}
        </ScrollView>

        {warningBanner && (
          <View style={styles.violationBar}>
            <Text style={styles.violationTxt}>🚫 {warningBanner}</Text>
            <TouchableOpacity onPress={() => setWarningBanner(null)}>
              <Text style={styles.violationClose}>✕</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.inputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Discuss service details, location & schedule..."
            placeholderTextColor="#94A3B8"
            value={inputText}
            onChangeText={(txt) => {
              setInputText(txt);
              if (warningBanner) setWarningBanner(null);
            }}
            multiline
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && { backgroundColor: '#E2E8F0' }]}
            onPress={handleSend}
            disabled={!inputText.trim()}
          >
            <Text style={[styles.sendBtnTxt, !inputText.trim() && { color: '#94A3B8' }]}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  flex1: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF' },
  backBtn: { padding: 5, width: 60 },
  backTxt: { fontSize: 16, color: '#64748B', fontWeight: '700' },
  headerCenter: { alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '900', color: '#1E293B', marginBottom: 2 },
  onlineRow: { flexDirection: 'row', alignItems: 'center' },
  onlineDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#16A34A', marginRight: 4 },
  onlineTxt: { fontSize: 12, color: '#16A34A', fontWeight: '700' },
  chatContainer: { flex: 1, backgroundColor: '#F8FAFC' },
  securityNotice: { backgroundColor: '#FEF9C3', borderWidth: 1, borderColor: '#FDCB02', padding: 12, borderRadius: 10, marginBottom: 24, alignItems: 'center' },
  securityNoticeTxt: { fontSize: 12, color: '#854D0E', fontWeight: '700', textAlign: 'center', lineHeight: 18 },

  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: 20 },
  messageRowMe: { justifyContent: 'flex-end' },
  messageRowThem: { justifyContent: 'flex-start' },

  avatarImg: { width: 36, height: 36, borderRadius: 18, marginHorizontal: 8 },
  avatarPlaceholder: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#1E1E1E', justifyContent: 'center', alignItems: 'center', marginHorizontal: 8 },
  avatarTxt: { fontSize: 13, fontWeight: '900', color: '#FDCB02' },

  bubbleWrapper: { maxWidth: '72%' },
  bubble: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 },
  bubbleMe: { backgroundColor: '#FDCB02', borderBottomRightRadius: 4 },
  bubbleThem: { backgroundColor: '#FFF', borderWidth: 1, borderColor: '#E2E8F0', borderBottomLeftRadius: 4 },
  messageText: { fontSize: 15, lineHeight: 22 },
  timeTxt: { fontSize: 11, color: '#94A3B8', marginTop: 6, fontWeight: '600' },
  timeTxtMe: { textAlign: 'right', paddingRight: 4 },
  timeTxtThem: { textAlign: 'left', paddingLeft: 4 },

  violationBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#FEF2F2', borderTopWidth: 1, borderColor: '#FECACA', paddingHorizontal: 16, paddingVertical: 10 },
  violationTxt: { flex: 1, fontSize: 12, fontWeight: '700', color: '#DC2626', marginRight: 10 },
  violationClose: { fontSize: 14, fontWeight: '800', color: '#DC2626', paddingHorizontal: 4 },

  inputContainer: { flexDirection: 'row', padding: 16, borderTopWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFF', alignItems: 'flex-end' },
  textInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    paddingTop: 12,
    fontSize: 15,
    color: '#1E293B',
    maxHeight: 100,
    minHeight: 45,
    ...Platform.select({
      web: { outlineStyle: 'none' as any },
      default: {},
    }),
  },
  sendBtn: { backgroundColor: '#FDCB02', borderRadius: 20, paddingHorizontal: 20, paddingVertical: 12, marginLeft: 10, justifyContent: 'center', alignItems: 'center', height: 45 },
  sendBtnTxt: { color: '#1E1E1E', fontWeight: '900', fontSize: 14 }
});