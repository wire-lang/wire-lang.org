module Typo(input wire clk, input wire rst, input wire enable, output wire [3:0] count);
    Counter u (.clk(clk), .rst(rst), .en(enbale), .clear(1'b0), .count(count));
endmodule
