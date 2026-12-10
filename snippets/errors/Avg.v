module Avg(input wire [7:0] a, input wire [7:0] b, output wire [7:0] avg);
    assign avg = (a + b) >> 1;
endmodule
