package roomSplit.dto;

import lombok.*;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {
    private int status;
    private String message;
    private DashboardStatsDTO stats;
    private List<ExpenseDTO> recentExpenses;
    private List<CategoryBreakdownDTO> categoryBreakdown;
}
