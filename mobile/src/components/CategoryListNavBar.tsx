import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackHeaderProps } from '@react-navigation/native-stack';
import { Colors, FontSize } from '../theme';

export function CategoryListNavBar({ navigation, route, back, options }: NativeStackHeaderProps) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');

  const handleSearch = () => {
    if (search.trim()) {
      navigation.navigate('ProductList', { search: search.trim() } as never);
    }
  };

  return (
    <View style={[styles.wrapper, { paddingTop: insets.top }]}>
      <View style={styles.row}>
        {back && (
          <TouchableOpacity onPress={navigation.goBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
        )}

        <Text style={styles.title} numberOfLines={1}>
          {typeof options.title === 'string' ? options.title : ''}
        </Text>

        <View style={styles.searchWrapper}>
          <Ionicons name="search-outline" size={16} color={Colors.textTertiary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm..."
            placeholderTextColor={Colors.textTertiary}
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
        </View>

        <TouchableOpacity
          style={styles.iconBtn}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Cart' } as never)}
        >
          <Ionicons name="cart-outline" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingBottom: 10,
    gap: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 2,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '600',
    color: '#fff',
    maxWidth: 120,
  },
  searchWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 34,
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  iconBtn: {
    padding: 4,
  },
});
