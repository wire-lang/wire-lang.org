module Missing(input wire clk, input wire rst, input wire enable, output wire [3:0] count);
    Counter u (.clk(clk), .rst(rst), .en(enable), .count(count));
endmodule
