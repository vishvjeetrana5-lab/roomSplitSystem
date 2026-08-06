package roomSplit.dto;

import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStatsDTO {
    private double totalSpent;
    private double totalOwed;
    private double totalToReceive;
    private double netBalance;
    private int monthlyExpenses;
    private int settledCount;
    private int pendingCount;
    private int memberCount;
}