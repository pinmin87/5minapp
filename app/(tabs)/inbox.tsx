// app/(tabs)/inbox.tsx (铁律守护：已接通 Supabase 的全链路实时收件箱)
import { router, useFocusEffect } from 'expo-router';
import React, { useState, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, SafeAreaView, Image, ActivityIndicator } from 'react-native';
import { supabase } from '../../lib/supabase';

export default function InboxScreen() {
  const [activeFilter, setActiveFilter] = useState<'All' | 'Unread'>('All');
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // 核心：动态拉取该用户参与的所有对话
  const fetchInbox = async () => {
    if (conversations.length === 0) setLoading(true);
    
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setLoading(false); return; }
    
    const uid = session.user.id;
    setUserId(uid);

    // 查询买家或卖家是自己的对话
    const { data: convos } = await supabase
      .from('conversations')
      .select('*')
      .or(`buyer_id.eq.${uid},seller_id.eq.${uid}`)
      .order('updated_at', { ascending: false });

    if (convos && convos.length > 0) {
      const pIds = new Set(convos.flatMap(c => [c.buyer_id, c.seller_id]));
      
      // 架构师注入：直接拉取所有关联账户的最新资料
      const { data: profiles } = await supabase.from('profiles').select('*').in('id', Array.from(pIds));
      
      const pMap = (profiles || []).reduce((acc: any, p: any) => { acc[p.id] = p; return acc; }, {});

      const enriched = convos.map(c => {
        const isBuyer = c.buyer_id === uid;
        const otherPartyId = isBuyer ? c.seller_id : c.buyer_id;
        const otherProfile = pMap[otherPartyId] || {};
        
        // 核心修复：增加多个兜底字段，保证名字一定能拿到
        const displayName = otherProfile.display_name || otherProfile.full_name || otherProfile.username || 'Unknown User';
        
        return {
          id: c.id,
          lastMessage: c.last_message || 'Started a conversation',
          time: new Date(c.updated_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          jobContext: c.job_title || 'General Inquiry',
          unread: 0,
          user: {
            name: displayName,
            avatar: otherProfile.avatar_url,
            role: isBuyer ? 'Seller' : 'Buyer'
          }
        };
      });
      setConversations(enriched);
    } else {
      setConversations([]);
    }
    setLoading(false);
  };

  useFocusEffect(useCallback(() => { fetchInbox(); }, []));

  // 🚀 架构师注入：全局实时监听雷达 (监听聊天+监听改名)
  useEffect(() => {
    if (!userId) return;

    const channel = supabase.channel('inbox_global_updates')
      // 监听消息变动
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => { fetchInbox(); })
      // 核心修复：监听 profiles 表更新，一旦有人改名，这里瞬间捕捉！
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles' }, () => { fetchInbox(); })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);

  const handleCreateTestChat = async () => {
    if (!userId) return;
    const { data, error } = await supabase.from('conversations').insert([{
      job_id: 'test-job',
      job_title: 'Database Test Connect',
      buyer_id: userId,
      seller_id: userId,
      last_message: 'Testing Realtime...'
    }]).select().single();

    if (data) {
      router.push({ pathname: '/chat/[id]', params: { id: data.id } });
    } else {
      alert('Failed to create test chat: ' + (error?.message || ''));
    }
  };

  const filteredConversations = activeFilter === 'All' ? conversations : conversations.filter(c => c.unread > 0);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Inbox</Text>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{paddingHorizontal: 20}}>
          <TouchableOpacity style={[styles.filterChip, activeFilter === 'All' && styles.filterChipActive]} onPress={() => setActiveFilter('All')}>
            <Text style={[styles.filterChipTxt, activeFilter === 'All' && styles.filterChipTxtActive]}>All Messages</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.filterChip, activeFilter === 'Unread' && styles.filterChipActive]} onPress={() => setActiveFilter('Unread')}>
            <Text style={[styles.filterChipTxt, activeFilter === 'Unread' && styles.filterChipTxtActive]}>Unread</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
        {loading && conversations.length === 0 ? (
          <ActivityIndicator size="large" color="#10B981" style={{marginTop: 50}} />
        ) : filteredConversations.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={{fontSize: 40}}>📭</Text>
            <Text style={styles.emptyTxt}>Your inbox is empty</Text>
            <TouchableOpacity style={styles.createBtn} onPress={handleCreateTestChat}>
              <Text style={styles.createBtnTxt}>Create Test Conversation</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredConversations.map((chat) => (
            <TouchableOpacity 
              key={chat.id} 
              style={[styles.chatCard, chat.unread > 0 && styles.chatRowUnread]} 
              activeOpacity={0.7} 
              onPress={() => router.push({ pathname: '/chat/[id]', params: { id: chat.id } })}
            >
              <View style={styles.avatarContainer}>
                {chat.user.avatar ? (<Image source={{ uri: chat.user.avatar }} style={styles.avatarPlaceholder} />) : (<View style={styles.avatarPlaceholder}><Text style={{fontSize: 16, fontWeight:'900'}}>{chat.user.name.substring(0,1).toUpperCase()}</Text></View>)}
                <View style={styles.onlineDot} />
              </View>
              <View style={styles.chatContent}>
                <View style={styles.chatHeaderRow}>
                  <Text style={styles.chatTitle} numberOfLines={1}>{chat.user.name}</Text>
                  <Text style={styles.chatTime}>{chat.time}</Text>
                </View>
                <Text style={styles.lastMessage} numberOfLines={1}>{chat.lastMessage}</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  headerTitle: { fontSize: 28, fontWeight: '900', color: '#1E293B', marginBottom: 16 },
  filterContainer: { borderBottomWidth: 1, borderColor: '#F1F5F9', paddingBottom: 15, marginBottom: 10 },
  filterChip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', marginRight: 10 },
  filterChipActive: { backgroundColor: '#1E293B', borderColor: '#1E293B' },
  filterChipTxt: { fontSize: 13, fontWeight: '700', color: '#64748B' },
  filterChipTxtActive: { fontSize: 13, fontWeight: '700', color: '#FFF' },
  createBtn: { backgroundColor: '#10B981', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8, marginTop: 20 },
  createBtnTxt: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  chatCard: { flexDirection: 'row', paddingVertical: 16, paddingHorizontal: 20, borderBottomWidth: 1, borderColor: '#F1F5F9', alignItems: 'center' },
  avatarContainer: { position: 'relative', marginRight: 16 },
  avatarPlaceholder: { width: 52, height: 52, borderRadius: 16, backgroundColor: '#FEF3C7', justifyContent: 'center', alignItems: 'center' },
  onlineDot: { position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderRadius: 7, backgroundColor: '#10B981', borderWidth: 2, borderColor: '#FFF' },
  chatContent: { flex: 1, justifyContent: 'center' },
  chatHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  chatTitle: { fontSize: 16, fontWeight: '700', color: '#1E293B', flex: 1, marginRight: 10 },
  chatTime: { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  lastMessage: { fontSize: 14, color: '#64748B' },
  chatRowUnread: { backgroundColor: '#F0FDF4' },
  emptyState: { alignItems: 'center', marginTop: 100 },
  emptyTxt: { fontSize: 18, fontWeight: '800', color: '#1E293B', marginTop: 16 }
});