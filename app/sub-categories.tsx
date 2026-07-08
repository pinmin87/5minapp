// app/sub-categories.tsx
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
// 导入我们建好的全量字典
import { ALL_CATEGORY_DATA } from './constants/categories';

export default function SubCategoriesScreen() {
  const { largeName } = useLocalSearchParams();
  const categoryTitle = (largeName as string) || 'Graphics & Design';

  // 根据大分类名字去字典里抓取这一类的中分类数组
  const midCategories = ALL_CATEGORY_DATA[categoryTitle] || [];

  return (
    <View style={styles.container}>
      {/* 顶部安全的返回头 */}
      <View style={styles.header}>
        <TouchableOpacity 
          onPress={() => {
            // 🛡️ 商业级安全防护后退逻辑：有历史记录就退，没有就强行安全回首页
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }} 
          style={styles.backBtn}
        >
          <Text style={styles.backText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{categoryTitle}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {midCategories.length > 0 ? (
          midCategories.map((mid, index) => (
            <View key={index} style={styles.sectionCard}>
              {/* 画出中分类的标题（比如 Art & Illustration） */}
              <Text style={styles.subTitle}>{mid.name}</Text>
              
              <View style={styles.itemContainer}>
                {/* 画出这个中分类下的所有细分类条目 */}
                {mid.items.map((microItem: string, idx: number) => (
                  <TouchableOpacity 
                    key={idx} 
                    style={styles.itemRow}
                    activeOpacity={0.7}
                    onPress={() => router.push({
                      pathname: '/service-list',
                      params: { categoryName: microItem }
                    })}
                  >
                    <Text style={styles.itemText}>{microItem}</Text>
                    <Text style={styles.arrowText}>➔</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.emptyText}>Data synchronization in progress...</Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8f9fa' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 15, paddingVertical: 15, paddingTop: 50, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  backBtn: { padding: 5 },
  backText: { fontSize: 16, color: '#111111', fontWeight: '700' },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#111111' },
  scrollContent: { padding: 15 },
  sectionCard: { marginBottom: 25 },
  subTitle: { fontSize: 17, fontWeight: '800', color: '#333', marginBottom: 12, paddingLeft: 5 },
  itemContainer: { backgroundColor: '#fff', borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: '#eee' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 15, borderBottomWidth: 1, borderBottomColor: '#f9f9f9' },
  itemText: { fontSize: 15, color: '#555', fontWeight: '500' },
  arrowText: { fontSize: 12, color: '#ccc' },
  emptyText: { textAlign: 'center', marginTop: 100, color: '#999' }
});