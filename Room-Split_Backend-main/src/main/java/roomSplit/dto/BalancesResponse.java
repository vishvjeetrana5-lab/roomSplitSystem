package roomSplit.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
@Builder
public class BalancesResponse {
    private int status;
    private String message;
    private List<BalanceDTO> owe;
    private List<BalanceDTO> receive;
    private List<SettlementMatrixDTO> matrix;
}