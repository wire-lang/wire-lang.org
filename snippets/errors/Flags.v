module Flags(input wire [7:0] a, output wire zero, output wire odd);
    assign zero = (a == 8'd0);
endmodule
