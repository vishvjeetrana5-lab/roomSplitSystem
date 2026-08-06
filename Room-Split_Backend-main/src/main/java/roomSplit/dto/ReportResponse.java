package roomSplit.dto;

import lombok.*;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private int status;
    private String message;
    private double totalAmount;
    private int totalExpenses;
    private List<ExpenseDTO> expenses;
    private List<CategoryBreakdownDTO> categoryBreakdown;
}