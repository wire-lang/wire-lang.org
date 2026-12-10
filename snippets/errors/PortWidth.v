module PortWidth(input wire [11:0] sample, output wire [7:0] y);
    Scale u (.x(sample), .y(y));
endmodule
