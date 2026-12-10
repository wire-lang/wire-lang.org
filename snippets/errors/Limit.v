module Limit(input wire signed [7:0] x, input wire [7:0] limit, output wire over);
    assign over = x > limit;
endmodule
