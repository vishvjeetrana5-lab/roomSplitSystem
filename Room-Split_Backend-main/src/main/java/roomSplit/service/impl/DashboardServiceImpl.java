package roomSplit.service.impl;

import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import roomSplit.dto.*;
import roomSplit.entity.Expense;
import roomSplit.entity.ExpenseSplit;
import roomSplit.entity.User;
import roomSplit.exceptions.NotFoundException;
import roomSplit.repository.ExpenseRepository;
import roomSplit.repository.UserRepository;
import roomSplit.service.DashboardService;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardServiceImpl implements DashboardService {

    private static final String STATUS_UNPAID = "UNPAID";

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    @Override
    public DashboardResponse getDashboard(Long id) {
        User currentUser = getCurrentUser();
        List<Expense> allExpenses = expenseRepository.findAllOrderByDateDesc(id);

        double totalSpent = 0, totalOwed = 0, totalToReceive = 0;
        int settled = 0, pending = 0;

        for (Expense e : allExpenses) {
            ExpenseSplit mySplit = e.getSplits() == null ? null : e.getSplits().stream()
                    .filter(s -> s.getUser().getId().equals(currentUser.getId()))
                    .findFirst().orElse(null);

            if (mySplit == null) continue;

            if (e.getPaidBy().getId().equals(currentUser.getId())) {
                totalSpent += e.getAmount();
                for (ExpenseSplit s : e.getSplits()) {
                    if (!s.getUser().getId().equals(currentUser.getId())
                            && STATUS_UNPAID.equalsIgnoreCase(s.getStatus())) {
                        totalToReceive += s.getShareAmount();
                    }
                }
            } else {
                if (STATUS_UNPAID.equalsIgnoreCase(mySplit.getStatus())) {
                    totalOwed += mySplit.getShareAmount();
                    pending++;
                } else {
                    settled++;
                }
            }
        }

        DashboardStatsDTO stats = DashboardStatsDTO.builder()
                .totalSpent(round(totalSpent))
                .totalOwed(round(totalOwed))
                .totalToReceive(round(totalToReceive))
                .netBalance(round(totalToReceive - totalOwed))
                .monthlyExpenses(allExpenses.size())
                .settledCount(settled)
                .pendingCount(pending)
                .memberCount((int) userRepository.count())
                .build();

        List<ExpenseDTO> recentExpenses = allExpenses.stream()
                .limit(6)
                .map(this::toExpenseDTO)
                .collect(Collectors.toList());

        List<CategoryBreakdownDTO> categoryBreakdown = buildCategoryBreakdown(allExpenses);

        return DashboardResponse.builder()
                .status(200)
                .message("success")
                .stats(stats)
                .recentExpenses(recentExpenses)
                .categoryBreakdown(categoryBreakdown)
                .build();
    }

    private List<CategoryBreakdownDTO> buildCategoryBreakdown(List<Expense> expenses) {
        Map<String, Double> totals = new LinkedHashMap<>();
        for (Expense e : expenses) {
            totals.merge(e.getCategory(), e.getAmount(), Double::sum);
        }
        double grand = totals.values().stream().mapToDouble(Double::doubleValue).sum();
        double safeGrand = grand == 0 ? 1 : grand;

        return totals.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .map(entry -> CategoryBreakdownDTO.builder()
                        .category(entry.getKey())
                        .amount(round(entry.getValue()))
                        .percentage((int) Math.round((entry.getValue() / safeGrand) * 100))
                        .build())
                .collect(Collectors.toList());
    }

    // TODO: this duplicates ExpenseServiceImpl.toDTO() — consider extracting
    // a shared ExpenseMapper class both services can inject, to avoid drift.
    private ExpenseDTO toExpenseDTO(Expense expense) {
        List<ExpenseSplitDTO> splitDTOs = expense.getSplits() == null ? List.of() :
                expense.getSplits().stream().map(this::toSplitDTO).collect(Collectors.toList());

        return ExpenseDTO.builder()
                .id(expense.getId())
                .amount(expense.getAmount())
                .description(expense.getDescription())
                .category(expense.getCategory())
                .paidBy(expense.getPaidBy().getId())
                .paidByName(expense.getPaidBy().getName())
                .date(expense.getDate())
                .splitMethod(expense.getSplitMethod())
                .totalMembers(splitDTOs.size())
                .splits(splitDTOs)
                .createdAt(expense.getCreatedAt())
                .build();
    }

    private ExpenseSplitDTO toSplitDTO(ExpenseSplit split) {
        return ExpenseSplitDTO.builder()
                .id(split.getId())
                .expenseId(split.getExpense().getId())
                .userId(split.getUser().getId())
                .userName(split.getUser().getName())
                .shareAmount(split.getShareAmount())
                .status(split.getStatus())
                .build();
    }

    private double round(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    /**
     * Resolves the logged-in user from the SecurityContext.
     * ADJUST THIS if your JwtAuthFilter sets a different principal type —
     * e.g. if it's already your `User` entity, just cast directly and skip
     * the repository lookup. If it's a UserDetails whose username is the
     * mobile number, this should work as-is (rename findByPhoneNumber if
     * your UserRepository method is named differently).
     */
    private User getCurrentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getPrincipal() == null) {
            throw new NotFoundException("No authenticated user found");
        }
        Object principal = auth.getPrincipal();

        if (principal instanceof User) {
            return (User) principal;
        }
        if (principal instanceof UserDetails) {
            String identifier = ((UserDetails) principal).getUsername();
            return userRepository.findByPhoneNumber(identifier)
                    .orElseThrow(() -> new NotFoundException("User not found: " + identifier));
        }
        throw new NotFoundException("Unsupported principal type: " + principal.getClass());
    }
}