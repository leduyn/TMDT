import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, BorderRadius, Spacing, FontSize, FontWeight, Shadow } from '../../../theme';
import type { BadgeDTO, CertificateDTO, EvaluatedRuleDTO } from '../../../types/loyalty';
import { BadgeDetailModal } from '../modals/BadgeDetailModal';

interface BadgeGridProps {
  badges: BadgeDTO[];
  titles: string[];
  certificates: CertificateDTO[];
  rules: EvaluatedRuleDTO[];
}

export const BadgeGrid: React.FC<BadgeGridProps> = ({
  badges,
  titles,
  certificates,
  rules,
}) => {
  const [selectedBadge, setSelectedBadge] = useState<BadgeDTO | null>(null);

  const earnedCount = badges.filter((b) => b.earned).length;

  return (
    <View style={styles.container}>
      {/* SECTION 1: LUẬT THI ĐUA & NHIỆM VỤ */}
      {rules && rules.length > 0 && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="flag-outline" size={18} color={Colors.accent} />
              <Text style={styles.sectionTitle}>LUẬT THI ĐUA & THƯỞNG ({rules.length})</Text>
            </View>
          </View>

          {rules.map((rule) => (
            <View key={rule.id} style={styles.ruleItem}>
              <View style={styles.ruleLeft}>
                <View style={styles.ruleNameRow}>
                  <Text style={styles.ruleName}>{rule.name}</Text>
                  {rule.alreadyRewarded ? (
                    <View style={[styles.ruleStatusBadge, { backgroundColor: '#ECFDF5' }]}>
                      <Ionicons name="checkmark-circle" size={12} color={Colors.success} />
                      <Text style={[styles.ruleStatusText, { color: Colors.success }]}>
                        Đã nhận
                      </Text>
                    </View>
                  ) : rule.conditionMet ? (
                    <View style={[styles.ruleStatusBadge, { backgroundColor: '#FEF3C7' }]}>
                      <Ionicons name="sparkles" size={12} color="#D97706" />
                      <Text style={[styles.ruleStatusText, { color: '#D97706' }]}>
                        Đủ điều kiện
                      </Text>
                    </View>
                  ) : (
                    <View style={[styles.ruleStatusBadge, { backgroundColor: '#F1F5F9' }]}>
                      <Text style={[styles.ruleStatusText, { color: Colors.textTertiary }]}>
                        Đang tham gia
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={styles.ruleDesc}>{rule.description}</Text>

                <View style={styles.ruleRewardRow}>
                  {rule.rewardPoints > 0 && (
                    <View style={styles.rewardChip}>
                      <Ionicons name="star" size={11} color="#D97706" />
                      <Text style={styles.rewardChipText}>+{rule.rewardPoints} điểm</Text>
                    </View>
                  )}
                  {rule.rewardBadgeId && (
                    <View style={[styles.rewardChip, { backgroundColor: '#E0F2FE' }]}>
                      <Ionicons name="ribbon" size={11} color="#0284C7" />
                      <Text style={[styles.rewardChipText, { color: '#0284C7' }]}>
                        Huy hiệu: {rule.rewardBadgeId}
                      </Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* SECTION 2: BỘ SƯU TẬP HUY HIỆU */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <View style={styles.headerTitleRow}>
            <Ionicons name="ribbon-outline" size={18} color="#D97706" />
            <Text style={styles.sectionTitle}>
              HUY HIỆU THÀNH TÍCH ({earnedCount}/{badges.length})
            </Text>
          </View>
        </View>

        <View style={styles.badgeGrid}>
          {badges.map((badge) => (
            <TouchableOpacity
              key={badge.id}
              style={[styles.badgeTile, !badge.earned && styles.badgeTileLocked]}
              onPress={() => setSelectedBadge(badge)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.badgeIconWrapper,
                  badge.earned
                    ? { backgroundColor: '#FEF3C7', borderColor: '#FDE68A' }
                    : { backgroundColor: '#F8FAFC', borderColor: Colors.border },
                ]}
              >
                <Text style={[styles.badgeEmoji, !badge.earned && styles.badgeEmojiLocked]}>
                  {badge.icon || '🏅'}
                </Text>
                {!badge.earned && (
                  <View style={styles.lockOverlay}>
                    <Ionicons name="lock-closed" size={12} color={Colors.textTertiary} />
                  </View>
                )}
              </View>
              <Text
                style={[styles.badgeTileName, !badge.earned && styles.badgeTileNameLocked]}
                numberOfLines={2}
              >
                {badge.name}
              </Text>
              {badge.earned && (
                <View style={styles.earnedCheck}>
                  <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                </View>
              )}
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* SECTION 3: DANH HIỆU & BẰNG KHEN */}
      {((titles && titles.length > 0) || (certificates && certificates.length > 0)) && (
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.headerTitleRow}>
              <Ionicons name="trophy-outline" size={18} color="#2563EB" />
              <Text style={styles.sectionTitle}>DANH HIỆU & VINH DANH</Text>
            </View>
          </View>

          {/* Titles */}
          {titles && titles.length > 0 && (
            <View style={styles.honorList}>
              {titles.map((title, idx) => (
                <View key={idx} style={styles.honorItem}>
                  <Ionicons name="medal" size={16} color="#D97706" />
                  <Text style={styles.honorText}>{title}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Certificates */}
          {certificates && certificates.length > 0 && (
            <View style={styles.certList}>
              {certificates.map((cert) => (
                <View key={cert.id} style={styles.certCard}>
                  <Ionicons name="document-text-outline" size={20} color={Colors.primary} />
                  <View style={styles.certInfo}>
                    <Text style={styles.certTitle}>{cert.title}</Text>
                    <Text style={styles.certDesc}>{cert.description}</Text>
                    <Text style={styles.certDate}>
                      Ngày cấp: {new Date(cert.awardedAt).toLocaleDateString('vi-VN')}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      )}

      {/* Modal chi tiết */}
      <BadgeDetailModal
        visible={!!selectedBadge}
        badge={selectedBadge}
        onClose={() => setSelectedBadge(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
  },
  sectionCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadow.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    marginLeft: 6,
  },
  ruleItem: {
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  ruleLeft: {
    flex: 1,
  },
  ruleNameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  ruleName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  ruleStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  ruleStatusText: {
    fontSize: 10,
    fontWeight: FontWeight.bold,
    marginLeft: 3,
  },
  ruleDesc: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    lineHeight: 16,
    marginBottom: 4,
  },
  ruleRewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rewardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 6,
  },
  rewardChipText: {
    fontSize: 10,
    fontWeight: FontWeight.semibold,
    color: '#92400E',
    marginLeft: 3,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: -Spacing.xs,
  },
  badgeTile: {
    width: '33.33%',
    paddingHorizontal: Spacing.xs,
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  badgeTileLocked: {
    opacity: 0.6,
  },
  badgeIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    position: 'relative',
    marginBottom: 4,
  },
  badgeEmoji: {
    fontSize: 28,
  },
  badgeEmojiLocked: {
    opacity: 0.4,
  },
  lockOverlay: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.full,
    padding: 2,
  },
  badgeTileName: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  badgeTileNameLocked: {
    color: Colors.textTertiary,
  },
  earnedCheck: {
    marginTop: 2,
  },
  honorList: {
    marginBottom: Spacing.md,
  },
  honorItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.xs,
  },
  honorText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    color: '#B45309',
    marginLeft: Spacing.sm,
  },
  certList: {
    marginTop: Spacing.xs,
  },
  certCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#F8FAFC',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  certInfo: {
    flex: 1,
    marginLeft: Spacing.md,
  },
  certTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.textPrimary,
  },
  certDesc: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    marginVertical: 2,
  },
  certDate: {
    fontSize: 10,
    color: Colors.textTertiary,
  },
});
